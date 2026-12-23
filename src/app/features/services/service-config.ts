import { EnquiryType } from '../../core/models/engage.models';
import { OfferingModule } from '../../core/models/offerings.models';

/** The wording and enquiry type that differ between Events, MICE and Charters. */
export const SERVICE_CONFIG: Record<OfferingModule, {
  label: string;
  enquiryType: EnquiryType;
  enquiryPath: string;
  cta: string;
  listTitle: string;
  formTitle: string;
  formIntro: string;
}> = {
  events: {
    label: 'Events',
    enquiryType: 'event',
    enquiryPath: '/events/plan',
    cta: 'Plan my event',
    listTitle: 'Occasions we plan',
    formTitle: 'Tell us about your event',
    formIntro: 'Share the date, place and guest numbers you have in mind. We reply with ideas, venues and a quotation.',
  },
  mice: {
    label: 'MICE',
    enquiryType: 'mice',
    enquiryPath: '/mice/proposal',
    cta: 'Request a proposal',
    listTitle: 'What we manage',
    formTitle: 'Request a proposal',
    formIntro: 'Tell us about your company, group size and dates. We reply with options and a costed programme.',
  },
  charters: {
    label: 'Charters',
    enquiryType: 'charter',
    enquiryPath: '/charters/enquire',
    cta: 'Request charter options',
    listTitle: 'What you can charter',
    formTitle: 'Request a charter',
    formIntro: 'A charter means the whole vehicle is yours. Send your route, date and passenger numbers and we quote the options available.',
  },
};
