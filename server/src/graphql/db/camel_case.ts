import { CamelCasePlugin } from 'kysely'

// Some fields from goldsky are prepended with _, which messes up the camel case
// transformations with kysely. Manually handling that here.
class CamelCasePluginOverride extends CamelCasePlugin {
  protected override camelCase(str: string): string {
    if (str.charAt(0) === '_') {
      return `_${super.camelCase(str.slice(1))}`
    }
    return super.camelCase(str)
  }
}
export default CamelCasePluginOverride
