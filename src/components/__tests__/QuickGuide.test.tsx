// @vitest-environment jsdom

import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { QuickGuide } from '../QuickGuide'

describe('QuickGuide', () => {
  it('opens and closes guide steps', () => {
    render(
      <QuickGuide
        title="How to test"
        summary="A short summary"
        steps={['Choose data', 'Set options', 'Review result']}
        tips={['Keep the data complete']}
      />,
    )

    const toggle = screen.getByRole('button', { name: /How to test/ })
    expect(screen.queryByText('Choose data')).toBeNull()
    fireEvent.click(toggle)
    expect(screen.getByText('Choose data')).toBeTruthy()
    expect(screen.getByText('Keep the data complete')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Close quick guide' }))
    expect(screen.queryByText('Choose data')).toBeNull()
  })
})
