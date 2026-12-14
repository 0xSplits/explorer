import {
  ASTVisitor,
  FragmentDefinitionNode,
  GraphQLError,
  Kind,
  OperationDefinitionNode,
  SelectionSetNode,
  ValidationContext,
} from 'graphql'

type GetFragment = (name: string) => FragmentDefinitionNode | null | undefined

// Depth of the deepest field in a selection set. A top-level field such as
// `account` is depth 1, and each nested selection adds 1. Fragments add no
// depth of their own. Introspection fields (`__schema`, `__type`) are not
// counted, so schema tooling keeps working.
const selectionSetDepth = (
  selectionSet: SelectionSetNode,
  getFragment: GetFragment,
  visiting: Set<string>,
): number => {
  let max = 0
  for (const selection of selectionSet.selections) {
    let depth: number
    if (selection.kind === Kind.FIELD) {
      if (selection.name.value.startsWith('__')) continue
      depth = selection.selectionSet
        ? 1 + selectionSetDepth(selection.selectionSet, getFragment, visiting)
        : 1
    } else if (selection.kind === Kind.INLINE_FRAGMENT) {
      depth = selectionSetDepth(selection.selectionSet, getFragment, visiting)
    } else {
      const name = selection.name.value
      const fragment = getFragment(name)
      // Unknown or cyclic fragments are reported by graphql's own rules.
      if (!fragment || visiting.has(name)) continue
      visiting.add(name)
      depth = selectionSetDepth(fragment.selectionSet, getFragment, visiting)
      visiting.delete(name)
    }
    if (depth > max) max = depth
  }
  return max
}

export const getOperationDepth = (
  operation: OperationDefinitionNode,
  getFragment: GetFragment,
): number => selectionSetDepth(operation.selectionSet, getFragment, new Set())

// Validation rule that rejects operations nested deeper than maxDepth.
export const depthLimitRule =
  (maxDepth: number) =>
  (context: ValidationContext): ASTVisitor => ({
    OperationDefinition(operation) {
      const depth = getOperationDepth(operation, (name) =>
        context.getFragment(name),
      )
      if (depth > maxDepth) {
        const name = operation.name ? ` "${operation.name.value}"` : ''
        context.reportError(
          new GraphQLError(
            `Operation${name} has depth ${depth}, which exceeds the maximum query depth of ${maxDepth}.`,
            { nodes: [operation] },
          ),
        )
      }
    },
  })
