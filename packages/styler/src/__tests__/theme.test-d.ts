/**
 * Interpolations always get a theme (`{}` without a provider), so reading it
 * must type-check in strict mode. It was optional, and the documented
 * `({ theme }) => theme.colors.primary` failed with "possibly undefined".
 */
import { createGlobalStyle, css, styled } from '../index'

declare module '../ThemeProvider' {
  interface DefaultTheme {
    typeTest?: { brand: string }
  }
}

styled.h2`color: ${({ theme }) => theme.colors.primary};`
styled('h2')`color: ${(p) => p.theme.colors.primary};`
css`color: ${({ theme }) => theme.colors.primary};`
createGlobalStyle`body { color: ${({ theme }) => theme.colors.primary}; }`

// Keys of an augmented `DefaultTheme` keep their type
styled.h2`color: ${({ theme }) => theme.typeTest?.brand};`
// @ts-expect-error — not a key of the augmented object
styled.h2`color: ${({ theme }) => theme.typeTest?.brnad};`

// A callback that says the theme may be missing is still accepted
styled.h2`color: ${(p: { theme?: { a?: string } }) => p.theme?.a};`
