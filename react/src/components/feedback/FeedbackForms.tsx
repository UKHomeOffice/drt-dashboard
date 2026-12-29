import React from 'react';
import {Field, Form, Formik} from 'formik';
import {Box, Stack, TextField} from '@mui/material';
import Link from "@mui/material/Link";
import axios, {AxiosResponse} from "axios";
import {useParams} from "react-router-dom";
import ApiClient from "../../services/ApiClient";
import {Button as DrtButton, Checkboxes, Radios} from '@drt/drt-react';
import {customerPageTitleSuffix} from "../../utils/common";
import {Helmet} from "react-helmet";
import NotFoundPage from "../NotFoundPage";

interface FeedbackData {
  feedbackType: string;
  aORbTest: string;
  question_1: string;
  question_2: string;
  question_3: string;
  question_4: string;
  question_5: string;
}

const requiredMarker = <span aria-hidden="true" style={{color: '#DB0F24'}}> *</span>;

const FeedbackTextarea = ({name, label, hint}: {name: string; label: string; hint: string}) => {
  const id = `feedback-${name}`;
  return (
    <div className="govuk-form-group">
      <label className="govuk-label govuk-label--m" htmlFor={id}>{label}</label>
      <div className="govuk-hint" id={`${id}-hint`}>{hint}</div>
      <Field
        as={TextField}
        id={id}
        name={name}
        multiline
        rows={3}
        fullWidth
        sx={{maxWidth: '25rem'}}
        inputProps={{'aria-describedby': `${id}-hint`}}
      />
    </div>
  );
};

export function FeedbackForms() {

  const {feedbackType = ''} = useParams<{ feedbackType?: string }>();
  const {abVersion = ''} = useParams<{ abVersion?: string }>();
  const normalisedFeedbackType = feedbackType.toLowerCase();
  const normalisedABVersion = abVersion.toUpperCase();
  const isValidFeedbackType = ['banner', 'email'].includes(normalisedFeedbackType);
  const isValidABVersion = ['A', 'B'].includes(normalisedABVersion);

  if (!isValidFeedbackType || !isValidABVersion) {
    return <NotFoundPage/>;
  }

  const [currentQuestion, setCurrentQuestion] = React.useState(0);
  const [error, setError] = React.useState(false);
  const [question1, setQuestion1] = React.useState('');
  const [question2, setQuestion2] = React.useState('');
  const [question3, setQuestion3] = React.useState('');
  const [question4, setQuestion4] = React.useState('');
  const [errorText, setErrorText] = React.useState('');
  const [negativeQuality, setNegativeQuality] = React.useState(false);
  const [isConfirmed, setIsConfirmed] = React.useState(false);
  const handleConfirmation = () => {
    if (isConfirmed) {
      setCurrentQuestion(1);
    }
  };

  const confirmationStep = (
    <div>
      <Box
        role="group"
        aria-labelledby="feedback-note-heading"
        aria-describedby="feedback-note"
        sx={{mb: 2}}
      >
        <Box component="h2" id="feedback-note-heading" sx={{fontSize: 'inherit', mt: 0, mb: 1}}>Please Note:</Box>
        <Box component="p" id="feedback-note" sx={{mt: 0}}>
          As you're logged into DRT, the feedback you provide will be attributed to your Home Office email address.
          This means the DRT team will know that it's your response. However, your feedback will not be shared wider,
          and no one in your line management chain will know what you said.
        </Box>
        <Checkboxes
          name="feedback-confirmation"
          options={[{
            value: 'confirmed',
            label: 'I confirm I am aware my feedback submission will not be anonymous to the DRT team',
          }]}
          value={isConfirmed ? ['confirmed'] : []}
          onChange={values => setIsConfirmed(values.includes('confirmed'))}
          small
        />
      </Box>
      <DrtButton
        className="feedback-action-button"
        variant="primary"
        disabled={!isConfirmed}
        onClick={handleConfirmation}
      >
        Confirm and continue
      </DrtButton>
    </div>
  );

  const questionOneForm = (
    <Formik
      initialValues={{question1: '', text: ''}}
      onSubmit={(values) => {
        if (values.question1 === '' || values.question1 === undefined) {
          setError(true);
        } else if (values.question1 === 'other') {
          if (values.text === '') {
            setError(true);
          } else {
            setQuestion1(values.text)
            setCurrentQuestion(2);
            setError(false);
          }
        } else {
          setQuestion1(values.question1)
          setCurrentQuestion(2);
          setError(false);
        }
      }}
    >
      {({setFieldValue, values}) => (
        <Form>
          <p>Question 1 of 5</p>
          <Radios
            name="question1"
            label={<>How would you describe your role?{requiredMarker}</>}
            legendSize="m"
            error={error ? 'Please select your role at Border force' : undefined}
            value={values.question1 ?? ''}
            onChange={value => setFieldValue('question1', value)}
            options={[
              {value: 'National manager', label: 'National manager'},
              {value: 'Regional manager', label: 'Regional manager'},
              {value: 'Operational - front line', label: 'Operational - front line (eg Watch house and duty managers)'},
              {value: 'Operational - Back line', label: 'Operational - Back line (eg Support, Planning, Rostering, Performance)'},
              {
                value: 'other',
                label: 'Other',
                conditional: values.question1 === 'other' ? (
                  <>
                    <label className="govuk-label" htmlFor="feedback-other-role">Describe your role</label>
                    <Field as={TextField} id="feedback-other-role" name="text"/>
                  </>
                ) : undefined,
              },
            ]}
          />
          <DrtButton className="feedback-action-button" type="submit" variant="primary">Continue</DrtButton>
        </Form>
      )}
    </Formik>
  );

  const questionTwoForm = (
    <Formik
      initialValues={{question2: ''}}
      onSubmit={(values) => {
        if (values.question2 === '' || values.question2 === undefined) {
          setError(true);
        } else {
          if (values.question2 === 'Bad' || values.question2 === 'Very bad') {
            setNegativeQuality(true);
            setCurrentQuestion(4);
          } else {
            setCurrentQuestion(3);
          }
          setQuestion2(values.question2)
          setError(false);
        }
      }}
    >
      {({setFieldValue, values}) => (
        <Form>
          <p>Question 2 of 5</p>
          <Radios
            name="question2"
            label={<>Overall, what did you think of the quality of DRT?{requiredMarker}</>}
            legendSize="m"
            error={error ? 'Please select an option' : undefined}
            value={values.question2 ?? ''}
            onChange={value => setFieldValue('question2', value)}
            options={['Very good', 'Good', 'Average', 'Bad', 'Very bad'].map(value => ({value, label: value}))}
          />
          <DrtButton className="feedback-action-button" type="submit" variant="primary">Continue</DrtButton>
        </Form>
      )}
    </Formik>
  )

  const questionThreeForm = (
    <Formik
      initialValues={{question3: ''}}
      onSubmit={(values) => {
        if (values.question3 === undefined) {
          setQuestion3('')
          setQuestion4('')
        } else {
          setQuestion3(values.question3)
          setQuestion4('')
        }
        setCurrentQuestion(4);
        setError(false);

      }}
    >
      <Form>
        <p>Question 3 of 5</p>
        <FeedbackTextarea
          name="question3"
          label="What did you like about DRT? (optional)"
          hint="If possible, please give examples"
        />
        <Stack direction="row" spacing={2} alignItems="baseline">
          <DrtButton className="feedback-action-button" type="submit" variant="primary">Continue</DrtButton>
          <Link href="#" onClick={() => handleEvent(4)}>Skip</Link>
        </Stack>
      </Form>
    </Formik>
  )

  const questionFourForm = (
    <Formik
      key={question4}
      initialValues={{question4: ''}}
      onSubmit={(values) => {
        if (values.question4 === undefined) {
          setQuestion4('')
        } else {
          setQuestion4(values.question4)
        }
        setCurrentQuestion(5);
        setError(false);
      }}
    >
      <Form>
        <p>Question {negativeQuality ? "3 of 4" : "4 of 5"}</p>
        <FeedbackTextarea
          name="question4"
          label="What did you think could be improved in DRT? (optional)"
          hint="If possible, please give examples and provide suggestions"
        />
        <Stack direction="row" spacing={2} alignItems="baseline">
          <DrtButton className="feedback-action-button" type="submit" variant="primary">Continue</DrtButton>
          <Link href="#" onClick={() => handleEvent(5)}>Skip</Link>
        </Stack>
      </Form>
    </Formik>
  )

  const questionFiveForm = (
    <Formik
      initialValues={{question5: ''}}
      onSubmit={(values) => {
        if (values.question5 === '' || values.question5 === undefined) {
          setError(true);
        } else {
          setError(false);

          const feedbackData: FeedbackData = {
            feedbackType: normalisedFeedbackType,
            aORbTest: normalisedABVersion,
            question_1: question1,
            question_2: question2,
            question_3: question3,
            question_4: question4,
            question_5: values.question5,
          }
          const handleResponse = (response: AxiosResponse) => {
            if (response.status === 200) {
              response.data
              setCurrentQuestion(6)
            } else {
              setCurrentQuestion(5)
              response.data
            }
          }

          axios.post(ApiClient.feedbackEndpoint, feedbackData)
            .then(response => handleResponse(response))
            .then(data => {
              console.log(data);
            })
            .catch(error => {
              setErrorText('There was a problem saving the feedback data. Please try again later.');
              console.error(error);
            });
        }
      }}
    >
      {({setFieldValue, values}) => (
        <Form>
          <p>Question {negativeQuality ? "4 of 4" : "5 of 5"}</p>
          <Radios
            name="question5"
            label={<>Would you be interested in participating in a workshop? (takes 30 minutes){requiredMarker}</>}
            legendSize="m"
            hint="This will help us improve DRT for you and your colleagues."
            error={error ? 'Please select if you would be interested in participating in a workshop' : undefined}
            value={values.question5 ?? ''}
            onChange={value => setFieldValue('question5', value)}
            options={[
              {value: 'Yes', label: 'Yes'},
              {value: 'No', label: 'No'},
            ]}
          />
          <DrtButton className="feedback-action-button" type="submit" variant="primary">Submit feedback</DrtButton>
          {errorText && <p className="govuk-error-message" role="alert">{errorText}</p>}
        </Form>
      )}
    </Formik>
  );

  const handleEvent = (questionValue: number) => {
    setCurrentQuestion(questionValue);
  }

  const closeFeedback = (
    <div>
      <h2 className="govuk-label govuk-label--m">Thank you for your feedback.</h2>
      {normalisedFeedbackType === 'email' ?
        <p>You may now close this window.</p> :
        <DrtButton className="feedback-action-button" variant="primary" onClick={() => window.close()}>Exit Feedback</DrtButton>
      }
    </div>
  )

  const displayQuestion = () => {
    switch (currentQuestion) {
      case 1:
        return questionOneForm;
      case 2:
        return questionTwoForm;
      case 3:
        return questionThreeForm;
      case 4:
        return questionFourForm;
      case 5:
        return questionFiveForm;
      case 6:
        return closeFeedback;
    }
  };

  return <>
    <Helmet>
      <title>Feedback {customerPageTitleSuffix}</title>
    </Helmet>
    <Stack sx={{
      maxWidth: '42rem',
      fontFamily: 'Roboto, Arial, sans-serif',
      fontSize: '1.1875rem',
      lineHeight: 25 / 19,
      color: 'var(--govuk-text-colour, #0b0c0c)',
      '& .MuiInputBase-root': {font: 'inherit'},
    }}>
      <Box component="h1" sx={{mt: 1, mb: 2, fontSize: {xs: '1.5rem', sm: '2.25rem'}, lineHeight: 1.15}}>
        {currentQuestion === 0 ? "Providing feedback on Dynamic Response Tool (DRT)" : "DRT Feedback"}
      </Box>
      {currentQuestion === 0 ? confirmationStep : displayQuestion()}
    </Stack>
  </>
}
