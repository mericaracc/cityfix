import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { createIssue } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { CATEGORIES, DISTRICTS, LIMITS, STORAGE_KEYS } from '../constants.js';
import { validateReport } from '../validation.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useStoredState from '../hooks/useStoredState.js';
import CategoryPicker from '../components/CategoryPicker.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import ErrorSummary from '../components/ErrorSummary.jsx';
import LocationPicker from '../components/LocationPicker.jsx';
import NearbyReports from '../components/NearbyReports.jsx';
import PageHeader from '../components/PageHeader.jsx';
import PhotoField from '../components/PhotoField.jsx';
import ReportSuccess from '../components/ReportSuccess.jsx';
import TextField, { FieldError } from '../components/TextField.jsx';

const EMPTY_FORM = { title: '', description: '', category: '', district: '', address: '', reporterName: '' };

// Which element to focus when an error link in the summary is used.
const FIELD_IDS = {
  title: 'title',
  description: 'description',
  category: 'category-road',
  district: 'district',
  address: 'address',
  location: 'place-pin',
  reporterName: 'reporterName',
  photo: 'photo',
};

export default function ReportPage() {
  useDocumentTitle('Report a problem');
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  // The Home page category cards link to /report?category=<id>; a signed-in user's name is filled in.
  const [values, setValues] = useState(() => {
    const category = searchParams.get('category');
    return {
      ...EMPTY_FORM,
      category: CATEGORIES.some((item) => item.id === category) ? category : '',
      reporterName: user?.name ?? '',
    };
  });
  const [location, setLocation] = useState(null); // optional map pin: { lat, lng } or null
  const [photo, setPhoto] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdIssue, setCreatedIssue] = useState(null);
  const [, setMyReports] = useStoredState(STORAGE_KEYS.myReports, []);
  const summaryRef = useRef(null);

  // On a fresh page load the sign-in check finishes after the form appears; fill the name then,
  // unless the person already typed something.
  useEffect(() => {
    if (user) setValues((current) => (current.reporterName ? current : { ...current, reporterName: user.name }));
  }, [user]);

  // After a failed submit, move focus to the error summary so it is read out first.
  useEffect(() => {
    if (Object.keys(errors).length > 0) summaryRef.current?.focus();
  }, [errors]);

  function updateField(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  function fieldProps(field) {
    return {
      id: field,
      value: values[field],
      error: errors[field],
      onChange: (event) => updateField(field, event.target.value),
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError(null);

    const validationErrors = validateReport(values, location, photo);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    const formData = new FormData();
    Object.entries(values).forEach(([field, value]) => formData.append(field, value.trim()));
    // The API wants both coordinates or neither, so they are only sent when a pin exists.
    if (location) {
      formData.append('lat', String(location.lat));
      formData.append('lng', String(location.lng));
    }
    if (photo) formData.append('photo', photo);

    setSubmitting(true);
    try {
      const issue = await createIssue(formData);
      setMyReports((reports) => [
        { id: issue.id, trackingCode: issue.trackingCode, title: issue.title, createdAt: issue.createdAt },
        ...reports,
      ]);
      setCreatedIssue(issue);
    } catch (err) {
      // Field errors from the server go next to the fields; anything else is shown above the button.
      if (err.details) setErrors(err.details);
      else setSubmitError(err);
    } finally {
      setSubmitting(false);
    }
  }

  function handleReportAnother() {
    setValues({ ...EMPTY_FORM, reporterName: user?.name ?? '' });
    setLocation(null);
    setPhoto(null);
    setErrors({});
    setCreatedIssue(null);
  }

  if (createdIssue) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <ReportSuccess issue={createdIssue} onReportAnother={handleReportAnother} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <PageHeader title="Report a problem">
        Tell the city what is wrong and where. It takes about two minutes and you do not need an account.
      </PageHeader>

      {/* The form sits in one white card, capped at a comfortable reading width. */}
      <div className="max-w-3xl">
        <form onSubmit={handleSubmit} noValidate className="card space-y-8 p-5 sm:p-8">
          {Object.keys(errors).length > 0 && <ErrorSummary ref={summaryRef} errors={errors} fieldIds={FIELD_IDS} />}

          <CategoryPicker value={values.category} error={errors.category} onChange={(value) => updateField('category', value)} />

          <TextField
            {...fieldProps('title')}
            label="Short title"
            hint="For example: Deep pothole at the bus stop"
            maxLength={LIMITS.title.max}
          />
          <TextField
            {...fieldProps('description')}
            label="What is the problem?"
            hint={`What did you see, how long has it been there, who is affected? ${LIMITS.description.min} to ${LIMITS.description.max} characters.`}
            multiline
            maxLength={LIMITS.description.max}
          />

          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <label htmlFor="district" className="label">
                District
              </label>
              <select
                id="district"
                name="district"
                value={values.district}
                onChange={(event) => updateField('district', event.target.value)}
                aria-invalid={errors.district ? 'true' : 'false'}
                aria-describedby={errors.district ? 'district-error' : undefined}
                className="input"
              >
                <option value="">Choose a district</option>
                {DISTRICTS.map((district) => (
                  <option key={district.id} value={district.id}>
                    {district.label}
                  </option>
                ))}
              </select>
              {errors.district && <FieldError id="district-error">{errors.district}</FieldError>}
            </div>
            <TextField
              {...fieldProps('address')}
              label="Street address or landmark"
              autoComplete="street-address"
              maxLength={LIMITS.address.max}
            />
          </div>

          <LocationPicker location={location} error={errors.location} onChange={setLocation} />
          <NearbyReports location={location} />

          <PhotoField file={photo} error={errors.photo} onChange={setPhoto} />

          <TextField
            {...fieldProps('reporterName')}
            label="Your name"
            optional
            hint={
              user
                ? `Signed in as ${user.name}: this report is also saved under My reports. Your name is shown publicly; leave it empty to use your account name.`
                : 'Leave empty to report as Anonymous. Your name is shown publicly.'
            }
            autoComplete="name"
            maxLength={LIMITS.reporterName.max}
          />

          {submitError && <ErrorMessage error={submitError} />}

          <button type="submit" className="btn-primary w-full py-2.5 sm:w-auto" disabled={submitting}>
            {submitting ? 'Sending report…' : 'Send report'}
          </button>
        </form>
      </div>
    </div>
  );
}
