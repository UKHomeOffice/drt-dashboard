import * as React from 'react'
import {fireEvent, render} from '@testing-library/react'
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

    enterDate(getByLabelText('Start'), '01/08/2026')
    enterDate(getByLabelText('End'), '02/08/2026')
    fireEvent.click(getByLabelText('LHR'))
    fireEvent.click(getByText('Create Report'))

    expect(requestDownload).toHaveBeenCalledWith(
      [{port: 'LHR', terminals: ['T2']}],
      'passengers-port',
      '2026-08-01',
      '2026-08-02',
    )
  })

  it('allows selecting the end date first', () => {
    const {requestDownload, getByLabelText, getByText} = renderDownloadManager()

    enterDate(getByLabelText('End'), '02/08/2026')
    enterDate(getByLabelText('Start'), '01/08/2026')
    fireEvent.click(getByLabelText('LHR'))
    fireEvent.click(getByText('Create Report'))

    expect(requestDownload).toHaveBeenCalledWith(
      [{port: 'LHR', terminals: ['T2']}],
      'passengers-port',
      '2026-08-01',
      '2026-08-02',
    )
  })

  it('shows an error and prevents submission when the start date is after the end date', () => {
    const {requestDownload, getByLabelText, getByText} = renderDownloadManager()

    enterDate(getByLabelText('Start'), '02/08/2026')
    enterDate(getByLabelText('End'), '01/08/2026')

    expect(getByText('Start date cannot be after end date.', {selector: 'li'})).toBeInTheDocument()
    const submitButton = createReportButton(getByText)

    fireEvent.click(getByLabelText('LHR'))
    fireEvent.click(submitButton)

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

    enterDate(getByLabelText('Start'), '01/08/2026')
    enterDate(getByLabelText('End'), '01/08/2026')
    expect(getByLabelText('Daily passenger breakdown')).toBeDisabled()
  })
})

