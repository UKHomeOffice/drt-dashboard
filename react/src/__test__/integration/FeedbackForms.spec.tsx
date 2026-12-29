import React from 'react';
import {render, screen, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axios from 'axios';
import {MemoryRouter, Route, Routes} from 'react-router-dom';
import {FeedbackForms} from '../../components/feedback/FeedbackForms';
import ApiClient from '../../services/ApiClient';

jest.mock('axios');

const renderFeedback = () => {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={['/feedback/email/A']}>
      <Routes>
        <Route path="/feedback/:feedbackType/:abVersion" element={<FeedbackForms/>}/>
      </Routes>
    </MemoryRouter>,
  );
  return user;
};

const startFeedback = async () => {
  const user = renderFeedback();
  await user.click(screen.getByRole('checkbox', {name: /I confirm/}));
  await user.click(screen.getByRole('button', {name: 'Confirm and continue'}));
  return user;
};

describe('<FeedbackForms />', () => {
  it('links the privacy notice to the confirmation checkbox group and requires keyboard confirmation', async () => {
    const user = renderFeedback();
    const confirmation = screen.getByRole('group', {name: 'Please Note:'});
    const checkbox = within(confirmation).getByRole('checkbox', {name: /I confirm/});
    const continueButton = screen.getByRole('button', {name: 'Confirm and continue'});

    expect(screen.getByRole('heading', {name: 'Providing feedback on Dynamic Response Tool (DRT)'})).toBeInTheDocument();
    expect(within(confirmation).getByText(/attributed to your Home Office email address/, {selector: 'p'})).toBeVisible();
    expect(confirmation).toHaveAccessibleDescription(/attributed to your Home Office email address/);
    expect(continueButton).toBeDisabled();
    await user.tab();
    expect(checkbox).toHaveFocus();
    await user.keyboard(' ');
    expect(checkbox).toBeChecked();
    expect(continueButton).toBeEnabled();
    await user.keyboard(' ');
    expect(continueButton).toBeDisabled();
    await user.keyboard(' ');
    await user.tab();
    await user.keyboard('{Enter}');

    expect(screen.getByRole('group', {name: 'How would you describe your role?'})).toBeInTheDocument();
  });

  it('associates the missing-answer error with the role radio group', async () => {
    const user = await startFeedback();
    const roleGroup = screen.getByRole('group', {name: 'How would you describe your role?'});
    expect(within(roleGroup).queryByRole('textbox', {name: 'Describe your role'})).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', {name: 'Continue'}));

    expect(roleGroup).toHaveAccessibleDescription(/Please select your role at Border force/);
    expect(within(roleGroup).getByRole('radio', {name: 'Other'})).toHaveAttribute('aria-invalid', 'true');
  });

  it('lets keyboard users enter an Other role and submits the selected workshop answer', async () => {
    jest.mocked(axios.post).mockResolvedValue({status: 200});
    const user = await startFeedback();
    const roleGroup = within(screen.getByRole('group', {name: 'How would you describe your role?'}));

    await user.tab();
    expect(roleGroup.getByRole('radio', {name: 'National manager'})).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(roleGroup.getByRole('radio', {name: 'Other'})).toBeChecked();
    await user.tab();
    expect(roleGroup.getByRole('textbox', {name: 'Describe your role'})).toHaveFocus();
    await user.keyboard('Shift coordinator');
    await user.click(screen.getByRole('button', {name: 'Continue'}));

    const qualityGroup = within(await screen.findByRole('group', {name: /quality of DRT/}));
    await user.click(qualityGroup.getByRole('radio', {name: 'Bad'}));
    await user.click(screen.getByRole('button', {name: 'Continue'}));
    const improvements = await screen.findByRole('textbox', {name: 'What did you think could be improved in DRT? (optional)'});
    expect(improvements).toHaveAccessibleDescription('If possible, please give examples and provide suggestions');
    await user.type(improvements, 'Clearer arrival charts');
    await user.click(screen.getByRole('button', {name: 'Continue'}));

    const workshopGroup = await screen.findByRole('group', {name: /participating in a workshop/});
    expect(workshopGroup).toHaveAccessibleDescription('This will help us improve DRT for you and your colleagues.');
    await user.click(within(workshopGroup).getByRole('radio', {name: 'Yes'}));
    await user.click(screen.getByRole('button', {name: 'Submit feedback'}));

    expect(await screen.findByText('Thank you for your feedback.')).toBeInTheDocument();
    expect(axios.post).toHaveBeenCalledWith(ApiClient.feedbackEndpoint, {
      feedbackType: 'email',
      aORbTest: 'A',
      question_1: 'Shift coordinator',
      question_2: 'Bad',
      question_3: '',
      question_4: 'Clearer arrival charts',
      question_5: 'Yes',
    });
  });
});
