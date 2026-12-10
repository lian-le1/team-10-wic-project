import { Link } from 'react-router'
import ProsePage, { ProseSection, StudentProjectNote } from '../components/ProsePage'
import { helpMailto, HELP_EMAIL, textLinkClasses } from '../lib/contact'

export default function TermsPage() {
  return (
    <ProsePage eyebrow="Terms" title="Terms of use" intro="The short version: this is a student project for trying out an idea, not a medical service.">
      <StudentProjectNote />

      <ProseSection title="Using CareCapsule">
        <p>
          You can use CareCapsule to try out coordinating care with your family. Use made-up information. Don't rely on
          it to manage anyone's real medications.
        </p>
      </ProseSection>

      <ProseSection title="No medical advice">
        <p>
          CareCapsule only organizes what you enter. It doesn't check doses, interactions or schedules. Always follow
          your doctor's and pharmacist's directions, and call emergency services in an emergency.
        </p>
      </ProseSection>

      <ProseSection title="No guarantees">
        <p>
          The app may change, stop working or be reset at any time, and data may be lost. It's provided as is, without
          any warranty.
        </p>
      </ProseSection>

      <ProseSection title="Be kind">
        <p>Only invite people you know, and don't use CareCapsule to harass anyone or to break the law.</p>
      </ProseSection>

      <ProseSection title="Questions">
        <p>
          Read our{' '}
          <Link to="/privacy" className={textLinkClasses}>
            privacy approach
          </Link>{' '}
          or email{' '}
          <a href={helpMailto} className={textLinkClasses}>
            {HELP_EMAIL}
          </a>
          .
        </p>
      </ProseSection>
    </ProsePage>
  )
}
