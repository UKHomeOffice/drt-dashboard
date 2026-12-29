import * as React from 'react'
import moment from 'moment'
import {fireEvent, render, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {ConfigValues} from '../../model/Config'
import {UserProfile} from '../../model/User'
import {DownloadManager} from '../../components/downloadmanager/DownloadManager'
import ValidationService from '../../services/ValidationService'
import {downloadManagerFormValidation} from '../../components/downloadmanager/downloadManagerValidations'

const config: ConfigValues = {
  portsByRegion: [{name: 'Central', ports: ['LHR']}],
  ports: [{iata: 'LHR', terminals: ['T2']}],
  domain: 'drt.localhost',
  teamEmail: 'drt@example.com',
}

const user: UserProfile = {
  email: 'user@example.com',
  ports: ['LHR'],
  roles: [],
}

const renderDownloadManager = (requestDownload = jest.fn()) => {
  const queries = render(
    <DownloadManager
      status=""
      createdAt=""
      downloadUrl=""
      errors={[]}
      requestDownload={requestDownload}
      checkDownloadStatus={jest.fn()}
      user={user}
      config={config}
    />,
  )

  return {requestDownload, ...queries}
}

const enterDate = (input: HTMLElement, value: string) => {
  fireEvent.change(input, {target: {value}})
  fireEvent.blur(input)
}

const createReportButton = (getByText: (text: string) => HTMLElement): HTMLButtonElement => {
  const button = getByText('Create Report').closest('button')
  if (!button) throw new Error('Create Report button was not rendered')
  return button
}

describe('<DownloadManager />', () => {
  it('shows required-date errors and prevents submission when clicked without dates', () => {
    const {requestDownload, getByLabelText, getByText} = renderDownloadManager()
    const submitButton = createReportButton(getByText)

    expect(getByLabelText('Start')).toHaveValue('')
    expect(getByLabelText('End')).toHaveValue('')
    fireEvent.click(submitButton)

    expect(getByText('Please select one or more ports.')).toBeInTheDocument()
    expect(getByText('Please select a valid start date using the datepicker', {selector: 'li'})).toBeInTheDocument()
    expect(getByText('Please select a valid end date using the datepicker', {selector: 'li'})).toBeInTheDocument()
    expect(requestDownload).not.toHaveBeenCalled()
  })

  it('shows a top-level error and prevents submission when no ports are selected', () => {
    const {requestDownload, getByLabelText, getByText} = renderDownloadManager()

    enterDate(getByLabelText('Start'), '01/08/2026')
    enterDate(getByLabelText('End'), '02/08/2026')
    fireEvent.click(createReportButton(getByText))

    expect(getByText('Please select one or more ports.')).toBeInTheDocument()
    expect(requestDownload).not.toHaveBeenCalled()
  })

  it('allows selecting the start date first and submits a valid range', () => {
    const {requestDownload, getByLabelText, getByText} = renderDownloadManager()
    const startDate = moment().subtract(4, 'days')
    const endDate = moment().subtract(3, 'days')

    enterDate(getByLabelText('Start'), startDate.format('DD/MM/YYYY'))
    enterDate(getByLabelText('End'), endDate.format('DD/MM/YYYY'))
    fireEvent.click(getByLabelText('LHR'))
    fireEvent.click(getByText('Create Report'))

    expect(requestDownload).toHaveBeenCalledWith(
      [{port: 'LHR', terminals: ['T2']}],
      'passengers-port',
      startDate.format('YYYY-MM-DD'),
      endDate.format('YYYY-MM-DD'),
    )
  })

  it('allows selecting the end date first', () => {
    const {requestDownload, getByLabelText, getByText} = renderDownloadManager()
    const startDate = moment().subtract(4, 'days')
    const endDate = moment().subtract(3, 'days')

    enterDate(getByLabelText('End'), endDate.format('DD/MM/YYYY'))
    enterDate(getByLabelText('Start'), startDate.format('DD/MM/YYYY'))
    fireEvent.click(getByLabelText('LHR'))
    fireEvent.click(getByText('Create Report'))

    expect(requestDownload).toHaveBeenCalledWith(
      [{port: 'LHR', terminals: ['T2']}],
      'passengers-port',
      startDate.format('YYYY-MM-DD'),
      endDate.format('YYYY-MM-DD'),
    )
  })

  it('disables start dates after the selected end date', () => {
    const {getByLabelText, container} = renderDownloadManager()
    const endDate = moment().subtract(2, 'days')
    const afterEndDate = endDate.clone().add(1, 'day').format('YYYY-MM-DD')

    enterDate(getByLabelText('End'), endDate.format('DD/MM/YYYY'))
    const startCalendarButton = container.querySelector<HTMLButtonElement>('button[aria-label="Choose start"]')
    if (!startCalendarButton) throw new Error('Start date calendar button was not rendered')
    fireEvent.click(startCalendarButton)

    expect(container.querySelector(`[data-date="${afterEndDate}"]`)).toBeDisabled()
  })

  it('disables end dates before the selected start date', () => {
    const {getByLabelText, container} = renderDownloadManager()
    const startDate = moment().subtract(2, 'days')
    const beforeStartDate = startDate.clone().subtract(1, 'day').format('YYYY-MM-DD')

    enterDate(getByLabelText('Start'), startDate.format('DD/MM/YYYY'))
    const endCalendarButton = container.querySelector<HTMLButtonElement>('button[aria-label="Choose end"]')
    if (!endCalendarButton) throw new Error('End date calendar button was not rendered')
    fireEvent.click(endCalendarButton)

    expect(container.querySelector(`[data-date="${beforeStartDate}"]`)).toBeDisabled()
  })

  it('leaves dates unbounded by the other field until a date is selected', () => {
    const startPicker = renderDownloadManager()
    const tomorrow = moment().add(1, 'day').format('YYYY-MM-DD')
    const startCalendarButton = startPicker.container.querySelector<HTMLButtonElement>(
      'button[aria-label="Choose start"]',
    )
    if (!startCalendarButton) throw new Error('Start date calendar button was not rendered')
    fireEvent.click(startCalendarButton)

    expect(startPicker.container.querySelector(`[data-date="${tomorrow}"]`)).toBeEnabled()
    startPicker.unmount()

    const endPicker = renderDownloadManager()
    const yesterday = moment().subtract(1, 'day').format('YYYY-MM-DD')
    const endCalendarButton = endPicker.container.querySelector<HTMLButtonElement>(
      'button[aria-label="Choose end"]',
    )
    if (!endCalendarButton) throw new Error('End date calendar button was not rendered')
    fireEvent.click(endCalendarButton)

    expect(endPicker.container.querySelector(`[data-date="${yesterday}"]`)).toBeEnabled()
  })

  it('rejects an end date before the selected start date', () => {
    const {requestDownload, getByLabelText, getByText} = renderDownloadManager()
    const startDate = moment().subtract(1, 'day')
    const endDate = moment().subtract(2, 'days')

    enterDate(getByLabelText('Start'), startDate.format('DD/MM/YYYY'))
    enterDate(getByLabelText('End'), endDate.format('DD/MM/YYYY'))

    expect(getByText(`Date must be on or after ${startDate.format('DD/MM/YYYY')}`, {selector: 'p'})).toBeInTheDocument()
    const submitButton = createReportButton(getByText)

    fireEvent.click(getByLabelText('LHR'))
    fireEvent.click(submitButton)

    expect(getByText('Please select a valid end date using the datepicker', {selector: 'li'})).toBeInTheDocument()
    expect(requestDownload).not.toHaveBeenCalled()
  })

  it('rejects reversed dates in form validation', () => {
    const errors = ValidationService.validateForm(downloadManagerFormValidation, {
      startDate: '2026-08-03',
      endDate: '2026-08-02',
      ports: ['LHR'],
    })

    expect(errors).toContainEqual({
      field: 'startDate',
      message: 'Start date cannot be after end date.',
    })
  })

  it('keeps daily passenger breakdown disabled for a same-day range', () => {
    const {getByLabelText} = renderDownloadManager()
    const sameDate = moment().subtract(1, 'day').format('DD/MM/YYYY')

    enterDate(getByLabelText('Start'), sameDate)
    enterDate(getByLabelText('End'), sameDate)
    expect(getByLabelText('Daily passenger breakdown')).toBeDisabled()
  })

  it('lets keyboard users select a breakdown and submits flight exports without the daily option', async () => {
    const keyboardUser = userEvent.setup()
    const {requestDownload, getByLabelText, getByRole} = renderDownloadManager()
    const startDate = moment().subtract(4, 'days')
    const endDate = moment().subtract(3, 'days')
    const breakdown = within(getByRole('group', {name: 'Passenger totals breakdown'}))
    const byPort = breakdown.getByRole('radio', {name: 'By port'})
    const byTerminal = breakdown.getByRole('radio', {name: 'By terminal'})
    const byFlight = breakdown.getByRole('radio', {name: 'By flight'})
    const daily = getByRole('checkbox', {name: 'Daily passenger breakdown'})

    enterDate(getByLabelText('Start'), startDate.format('DD/MM/YYYY'))
    enterDate(getByLabelText('End'), endDate.format('DD/MM/YYYY'))
    await keyboardUser.click(daily)
    await keyboardUser.click(getByLabelText('Central'))
    await keyboardUser.tab()
    await keyboardUser.tab()

    expect(byPort).toHaveFocus()
    expect(byPort).toBeChecked()
    await keyboardUser.keyboard('{ArrowDown}')
    expect(byTerminal).toHaveFocus()
    expect(byTerminal).toBeChecked()
    expect(daily).toBeEnabled()
    await keyboardUser.keyboard('{ArrowDown}')
    expect(byFlight).toHaveFocus()
    expect(byFlight).toBeChecked()
    expect(daily).toBeDisabled()

    await keyboardUser.tab()
    await keyboardUser.keyboard('{Enter}')
    expect(requestDownload).toHaveBeenCalledWith(
      [{port: 'LHR', terminals: ['T2']}],
      'arrivals',
      startDate.format('YYYY-MM-DD'),
      endDate.format('YYYY-MM-DD'),
    )
  })
})

