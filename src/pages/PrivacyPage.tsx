import { Link } from 'react-router'
import ProsePage, { ProseSection, StudentProjectNote } from '../components/ProsePage'
import { helpMailto, HELP_EMAIL, textLinkClasses } from '../lib/contact'

export default function PrivacyPage() {
  return (
    <ProsePage eyebrow="Privacy" title="Our approach to privacy" intro="What CareCapsule keeps, who can see it, and how to remove it, in plain words.">
      <StudentProjectNote />

      <ProseSection title="What we keep">
        <p>
          Your email address and password (handled by our sign-in provider, Supabase), and whatever your family enters:
          names, medications, dose times, doses marked as taken, check-ins, health notes and care team contacts.
        </p>
      </ProseSection>

      <ProseSection title="Who can see it">
        <p>
          Only approved members of your family space. A coordinator approves every request to join. People waiting for
          approval can't see your family's information.
        </p>
        <p>We don't sell your information, show ads, or share it with anyone else.</p>
      </ProseSection>

      <ProseSection title="What we don't do">
        <p>
          CareCapsule doesn't send emails, texts or notifications, and it doesn't give medical advice. Calendar reminders
          only exist if you add them to your own calendar.
        </p>
      </ProseSection>

      <ProseSection title="Removing your information">
        <p>
          Coordinators can remove people and medications in the app. To delete your account or your family space,
          email{' '}
          <a href={helpMailto} className={textLinkClasses}>
            {HELP_EMAIL}
          </a>
          . Because this is a student project, all data may also be reset at any time.
        </p>
        <p>
          See also our{' '}
          <Link to="/terms" className={textLinkClasses}>
            Terms
          </Link>
          .
        </p>
      </ProseSection>
    </ProsePage>
  )
}
