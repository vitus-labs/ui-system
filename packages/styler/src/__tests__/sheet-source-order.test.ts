import { createSheet } from '../sheet'

// Nested rules may share a specificity, so the later one must win, as in
// native CSS, styled-components and Emotion. Found by fuzzing against Chrome.
const rules = (css: string) => {
  const { className, rules: text } = createSheet().prepare(css)
  return text.replaceAll(`.${className}`, '.x')
}

describe('source order around extracted at-rules', () => {
  it('keeps a nested rule after an at-rule with nested rules', () => {
    expect(
      rules(
        'color:red; @media print{&:hover{color:blue;}} &:hover{color:green;}',
      ),
    ).toBe(
      '.x{color:red;}@media print{.x{&:hover{color:blue;}}}.x{&:hover{color:green;}}',
    )
  })

  it('shares one wrapper between consecutive nested rules', () => {
    expect(
      rules(
        '@media print{&:hover{top:0;}} &:hover{top:1px;} &:focus{top:2px;} @media screen{top:3px;} a{top:4px;}',
      ),
    ).toBe(
      '@media print{.x{&:hover{top:0;}}}.x{&:hover{top:1px;}&:focus{top:2px;}}@media screen{.x{top:3px;}}.x{a{top:4px;}}',
    )
  })

  it('still collects declarations in the base rule', () => {
    expect(
      rules(
        '@media print{a{top:0;}} top:1px; a{top:2px;} background:url(data:a;b,c); left:0',
      ),
    ).toBe(
      '.x{top:1px; background:url(data:a;b,c); left:0}@media print{.x{a{top:0;}}}.x{a{top:2px;}}',
    )
  })

  it('adds no rule when at-rules hold declarations only', () => {
    expect(
      rules('top:0; @media print{top:1px;} &:hover{top:2px;} a{top:3px;}'),
    ).toBe('.x{top:0; &:hover{top:2px;} a{top:3px;}}@media print{.x{top:1px;}}')
  })
})
