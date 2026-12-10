import { Link } from 'react-router'
import ProsePage, { ProseSection } from '../components/ProsePage'
import { Accordion, AccordionItem } from '../components/ui/Accordion'
import { helpMailto, HELP_EMAIL, textLinkClasses } from '../lib/contact'

/** Steps for common tasks. The links go into the app, which asks you to sign in first if needed. */
const howTos = [
  {
    question: 'add a medication?',
    steps: 'Open Medication inventory and select "Add medication". Fill in the name, strength and daily times from the label, then save.',
    link: { to: '/medications/new', label: 'Add a medication' },
  },
  {
    question: 'invite someone?',
    steps:
      'Coordinators open Family management and select "Add someone". Choose whether they will use CareCapsule themselves: send an invitation and share your family code, or add them without a login.',
    link: { to: '/manage', label: 'Open Family management' },
  },
  {
    question: 'use Large view?',
    steps:
      'On Family overview, choose a person and turn on "Large view". You get big, simple dose cards for today. Select "Exit large view" to go back.',
    link: { to: '/today', label: 'Open Large view' },
  },
  {
    question: 'mark a dose as taken?',
    steps:
      'In Large view, tap the round check button at the end of the dose row. On Medication inventory or the Family calendar, select "Mark as taken" next to the dose. A missed dose can still be marked; it shows as taken late.',
    link: { to: '/family', label: 'Open Family overview' },
  },
]

const faqs = [
  {
    question: 'Who can join my family space?',
    answer: "Anyone you invite. A coordinator reviews requests before new members can see your family's information.",
  },
  {
    question: 'Can I be part of more than one family?',
    answer: 'Not yet. For now, each account belongs to one family space.',
  },
  {
    question: 'Does CareCapsule give medical advice?',
    answer:
      'No. Always confirm medication details with a doctor or pharmacist. Each person\'s care team contacts are on Medication inventory, under "Care team".',
  },
  {
    question: 'Does CareCapsule send reminders or notifications?',
    answer:
      'No. Nudges and check-ins are shown in the app only. To get reminders, add a medication\'s doses to your own calendar from "More options" on Medication inventory.',
  },
]

export default function HelpPage() {
  return (
    <ProsePage
      eyebrow="Help & support"
      title="How can we help?"
      intro="Quick answers for getting your family set up, and a way to reach us if you're stuck."
    >
      <ProseSection title="How do I…">
        <ul className="flex flex-col divide-y divide-mint-divider">
          {howTos.map((item) => (
            <li key={item.question} className="flex flex-col gap-2 py-5 first:pt-0">
              <h3 className="text-title font-extrabold text-ink">How do I {item.question}</h3>
              <p>{item.steps}</p>
              <Link to={item.link.to} className={`${textLinkClasses} self-start`}>
                {item.link.label} →
              </Link>
            </li>
          ))}
        </ul>
      </ProseSection>

      <ProseSection title="A few things to know">
        <Accordion>
          {faqs.map((faq) => (
            <AccordionItem key={faq.question} title={faq.question} defaultOpen>
              {faq.answer}
            </AccordionItem>
          ))}
        </Accordion>
      </ProseSection>

      <ProseSection title="Contact us">
        <p>
          Email us at{' '}
          <a href={helpMailto} className={textLinkClasses}>
            {HELP_EMAIL}
          </a>
          . Please don't include real medical information.
        </p>
      </ProseSection>
    </ProsePage>
  )
}
