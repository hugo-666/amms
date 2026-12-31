import { describe, expect, it } from 'vitest'
import {
  filterRows,
  parseCsv,
  parseImportFile,
  sortRows,
  toCsv,
  uniqueColumnValues,
} from '../table-utils'

describe('table plugin utils', () => {
  it('parses CSV with BOM, quoted commas and escaped quotes', () => {
    const rows = parseCsv('\uFEFFname,desc,price\r\n"A","a, b ""quoted""",12.5\r\nB,plain,3\r\n')
    expect(rows).toEqual([
      { name: 'A', desc: 'a, b "quoted"', price: '12.5' },
      { name: 'B', desc: 'plain', price: '3' },
    ])
    expect(parseCsv('only-header\n')).toEqual([])
  })

  it('serializes rows with configured columns and escapes special characters', () => {
    const csv = toCsv(
      [{ name: 'A,B', price: 12.5 }],
      [{ prop: 'name', label: 'Name' }, { prop: 'price', label: 'Price' }],
    )
    expect(csv).toBe('Name,Price\r\n"A,B",12.5')
  })

  it('loads JSON arrays and CSV files for import', () => {
    expect(parseImportFile('rows.json', '[{"id":1},{"id":2}]')).toEqual([{ id: 1 }, { id: 2 }])
    expect(parseImportFile('rows.csv', 'id,name\n1,Alpha\n')).toEqual([{ id: '1', name: 'Alpha' }])
    expect(() => parseImportFile('bad.json', '{"id":1}')).toThrow()
  })

  it('filters rows with OR inside a column and AND across columns', () => {
    const rows = [
      { category: 'Books', color: 'plum' },
      { category: 'Books', color: 'blue' },
      { category: 'Tools', color: 'plum' },
    ]
    expect(filterRows(rows, { category: ['Books'], color: ['plum', 'blue'] })).toEqual(rows.slice(0, 2))
    expect(filterRows(rows, {})).toEqual(rows)
  })

  it('sorts numbers and strings in both directions', () => {
    const rows = [{ price: 20, name: 'B' }, { price: 5, name: 'A' }, { price: 12, name: 'C' }]
    expect(sortRows(rows, 'price', 'ascending').map((row) => row.price)).toEqual([5, 12, 20])
    expect(sortRows(rows, 'name', 'descending').map((row) => row.name)).toEqual(['C', 'B', 'A'])
    expect(sortRows(rows, '', null)).toEqual(rows)
  })

  it('collects sorted unique values for column filters', () => {
    expect(uniqueColumnValues([{ c: 'b' }, { c: 'a' }, { c: 'b' }, { c: '' }], 'c')).toEqual(['a', 'b'])
  })
})
