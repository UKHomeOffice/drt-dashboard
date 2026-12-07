import ValidationService from "../../services/ValidationService"
import moment from "moment"
import { FormValidations } from "../../services/ValidationService";
import { FormError } from "../../services/ValidationService";
import { IsoDate } from '@drt/drt-react'

export const downloadManagerValidationMessages = {
  summaryTitle: 'There is an issue with the options you have selected:',
  startDateRequired: 'Please select a valid start date using the datepicker',
  endDateRequired: 'Please select a valid end date using the datepicker',
  invalidDateRange: 'Start date cannot be after end date.',
  portsRequired: 'Please select one or more ports.',
}

export interface DownloadManagerSelection {
  startDate: IsoDate | null
  endDate: IsoDate | null
  ports: string[]
}

export const isValidDownloadManagerDateRange = (startDate: string, endDate: string): boolean => {
  const start = moment(startDate)
  const end = moment(endDate)
  return start.isSameOrBefore(end, 'day')
}

export const validateDownloadManagerSelection = (
  selection: DownloadManagerSelection,
  includeRequired: boolean,
): FormError[] => {
  const validationErrors: FormError[] = []

  if (includeRequired && !selection.startDate) {
    validationErrors.push({field: 'startDate', message: downloadManagerValidationMessages.startDateRequired})
  }
  if (includeRequired && !selection.endDate) {
    validationErrors.push({field: 'endDate', message: downloadManagerValidationMessages.endDateRequired})
  }
  if (selection.startDate && selection.endDate &&
    !isValidDownloadManagerDateRange(selection.startDate, selection.endDate)) {
    validationErrors.push({field: 'startDate', message: downloadManagerValidationMessages.invalidDateRange})
  }
  if (includeRequired && selection.ports.length === 0) {
    validationErrors.push({field: 'ports', message: downloadManagerValidationMessages.portsRequired})
  }

  return validationErrors
}

export const downloadManagerFormValidation :FormValidations = {
  startDate: [
    {
      name: 'isDate',
      validator: ValidationService.common.isDate,
      message: downloadManagerValidationMessages.startDateRequired,
    },
    {
      name: 'required',
      validator: ValidationService.common.required,
      message: downloadManagerValidationMessages.startDateRequired,
    },
    {
      name: 'isBeforeEnd',
      validator: (value, otherFields) => {
        if (!otherFields?.endDate) return true;

        return isValidDownloadManagerDateRange(value, otherFields.endDate);
      },
      message: downloadManagerValidationMessages.invalidDateRange,
    },
  ],
  endDate: [
    {
      name: 'isDate',
      validator: ValidationService.common.isDate,
      message: downloadManagerValidationMessages.endDateRequired,
    },
    {
      name: 'required',
      validator: ValidationService.common.required,
      message: downloadManagerValidationMessages.endDateRequired,
    },
  ],
  ports: [
    {
      name: 'required',
      validator: (value) => {
        return (value.length > 0);
      },
      message: downloadManagerValidationMessages.portsRequired,
    }

  ],
}
