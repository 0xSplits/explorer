// NOTE: this is not used. Should we remove it?

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-nocheck
import React, { useRef, useEffect } from 'react'

import * as d3 from 'd3'

import styles from '~/styles/components/contract-detail/MiniPieChart.module.scss'
import { displayPercentage } from '~/utils/display'

//duplicating this because not sure where to put it
type PieChartData = {
  label: string
  value: number
}
const MiniPieChart = ({
  percent,
  ownershipData,
  index,
}: {
  percent: number
  ownershipData: PieChartData[]
  index: number
}) => {
  const ref = useRef<SVGSVGElement>(null)
  const percentage = ownershipData[index].value
  useEffect(() => {
    const svgEl = ref.current
    const data = [
      // ownershipData,
      [
        { label: 'filled', value: percent },
        { label: 'unfilled', value: 100 - percent },
      ],
    ]

    const margin = { top: 0, right: 0, bottom: 0, left: 0 }
    const r = 100
    const svg = d3
      .select(ref.current)
      .append('g')
      .data([data])

      .attr(
        'transform',
        'translate(' + (r + margin.left) + ',' + (r + margin.top) + ')',
      )

    const arc = d3.arc().innerRadius(90).outerRadius(r)
    const pie = d3.pie<PieChartData>().value((d: PieChartData): number => {
      return d.value
    })

    const colors = ['#06B245', '#1ec497', '#44de37', '#09BE0D', '#65CC8C']
    const pies = svg
      .selectAll('.pie')
      .data(data)
      .enter()
      .append('g')
      .attr('class', 'pie')
      .attr('style', (d) => {
        // d3-pie will put the lower value first, but we want the "filled"
        // value first for visual clarity
        if (d[0].value > 50) {
          return `transform: rotateY(180deg)`
        }
        return `transform: rotateY(0deg)`
      })

    pies
      .selectAll('.slice')
      .data(function (d) {
        return pie(d)
      })
      .enter()
      .append('path')
      .attr('d', arc)
      .style('stroke', 'white')
      .style('stroke-width', 1)
      .style('fill', (d, i) => {
        return colors[i % colors.length] //'#06B245' //i === 0 ? '#06B245' : 'transparent'
      })
      .style('fill-opacity', (d, i) => {
        return i === 0 ? '1' : '0.2'
      })

    //TODO: make genuine pie data and hide based on index of pie.
    return () => {
      //dont remove <defs/>
      d3.select(svgEl).selectAll('g').remove()
    }
  }, [percent])
  return (
    <div className={styles.wrap}>
      <svg
        viewBox="0,0,200,200"
        height={'100%'}
        width={'100%'}
        ref={ref}
        preserveAspectRatio="none"
      ></svg>
      <div className={styles.number}>{displayPercentage(percentage)}</div>
    </div>
  )
}

export default MiniPieChart
