// Residents get useful feedback for meaningless text while Bosnian words are accepted.
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { LanguageProvider } from '../i18n/LanguageProvider'
import ReportDetails from './ReportDetails'

function showDetails(title: string, description = 'The road is cracked.') {
  render(
    <LanguageProvider>
      <ReportDetails details={{ title, description }} attempted={false} onChange={() => {}} />
    </LanguageProvider>,
  )
}

test.each(['1231231231', 'aaaaaaaaaaaa', '12345 abc 678 999'])('rejects the title "%s" on blur', title => {
  showDetails(title)
  fireEvent.blur(screen.getByLabelText('Title'))
  expect(screen.getByRole('alert').textContent).toBe('Use words in the title, not only numbers or symbols')
})

test('a long enough description still needs three words of two or more letters', () => {
  showDetails('Broken pavement', 'A broken road')
  fireEvent.blur(screen.getByLabelText('Description'))
  expect(screen.getByRole('alert').textContent).toBe('Describe the problem in words (at least 3 words)')
})

test('letters with Bosnian accents count toward the word and letter limits', () => {
  showDetails('Šaht oštećen', 'Čađa guši đake')
  fireEvent.blur(screen.getByLabelText('Title'))
  fireEvent.blur(screen.getByLabelText('Description'))
  expect(screen.queryByRole('alert')).toBeNull()
})

test('offensive words get a field error, while ordinary Bosnian words pass', () => {
  showDetails('Fuuuck this pothole', 'Jebem ti ovu rupu na cesti')
  fireEvent.blur(screen.getByLabelText('Title'))
  fireEvent.blur(screen.getByLabelText('Description'))
  expect(screen.getAllByRole('alert').map(alert => alert.textContent)).toEqual([
    'Please remove offensive words from the report', 'Please remove offensive words from the report',
  ])
})

test('words that only contain an offensive word are not flagged', () => {
  showDetails('Hljeb na cesti', 'Žlijeb pun lišća, class assess')
  fireEvent.blur(screen.getByLabelText('Title'))
  fireEvent.blur(screen.getByLabelText('Description'))
  expect(screen.queryByRole('alert')).toBeNull()
})
