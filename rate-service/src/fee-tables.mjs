// Closing fees by state, without the lender's own fee (that comes from the lender's sheet).
// Only a state with a fee list approved by Summit is listed. Any other state is refused, never priced with Utah's fees.
import { lendersTitlePolicy } from '../../dist/mortgage-rates/sample-engine.mjs';

// Amounts and APR flags supplied by Summit (2026-12-07). A test keeps this list equal to the website's sample fee list.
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

/** { [state]: ({ noteAmount, baseLoan, price }) => fee rows } */
export const FEE_TABLES = Object.freeze({ UT: utah });
