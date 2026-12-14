// @ts-nocheck
// Ported from summit-website/rate-service/src by bluestep/port.mjs. Do not edit here.
import { lendersTitlePolicy } from './web/sample-engine';
const utah = ({ noteAmount }) => [
{ label: 'Credit report', category: 'other', amount: 133, aprCharge: false },
{ label: 'Appraisal', category: 'other', amount: 620, aprCharge: false },
{ label: 'Closing / escrow', category: 'title', amount: 325, aprCharge: true },
{ label: 'Endorsements', category: 'title', amount: 55, aprCharge: false },
{ label: 'Closing protection letter', category: 'title', amount: 25, aprCharge: true },
{ label: 'Wire / courier', category: 'title', amount: 25, aprCharge: true },
{ label: 'Recording', category: 'recording', amount: 90, aprCharge: false },
{ label: 'Lender’s title insurance', category: 'title', amount: lendersTitlePolicy(noteAmount, false), aprCharge: false },
];
export const FEE_TABLES = Object.freeze({ UT: utah });
