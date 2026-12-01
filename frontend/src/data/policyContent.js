// Structured policy content for Mega Pacific Metal and Steel Corp Terms & Conditions and Data Privacy Policy

export const POLICY_META = {
  companyName: 'Mega Pacific Metal and Steel Corp',
  effectiveDate: 'December 1, 2026',
  address: '#379 Aguinaldo Highway, Anabu 1-C, Imus City, Cavite',
  telephone: '(046) 416 9217',
  mobile: '0917 277 7727',
  email: 'megapacificmetal@gmail.com'
};

export const KEY_POLICY_HIGHLIGHTS = [
  {
    id: 'payment',
    label: 'Payment Options',
    value: '50% Downpayment + 50% COD / Pick-Up, or 100% Full Payment via PayPal'
  },
  {
    id: 'custom-cut',
    label: 'Order Approval',
    value: 'Paid amount becomes non-refundable once Sales staff approves the order'
  },
  {
    id: 'refund-time',
    label: 'Refund Turnaround',
    value: 'Approved refunds are processed within 3–5 business days'
  },
  {
    id: 'privacy',
    label: 'Data Protection',
    value: 'Protected under the Philippine Data Privacy Act (RA 10173)'
  }
];

export const TERMS_SECTIONS = [
  {
    id: 'ordering-and-specs',
    number: '01',
    title: 'Ordering & Custom-Cut Roofing Specifications',
    summary: 'How custom-cut roofing and steel orders are reviewed and confirmed.',
    paragraphs: [
      'When you place an order with Mega Pacific Metal and Steel Corp, roofing sheets and steel materials are cut and prepared according to the exact profile, color, thickness, cut length, and quantity you selected.',
      'Please review all measurements, colors, and product details carefully before confirming checkout. Stock availability and prices are confirmed once your payment is verified by our Finance team.'
    ],
    bullets: [
      'Customers are responsible for verifying roof dimensions, sheet counts, cut lengths, and color selections before placing an order.',
      'Minor color shade differences may appear between digital screens (including the 3D Roof View) and actual pre-painted steel coils.',
      'Coil inventory is reserved for your order once your required payment is verified.'
    ]
  },
  {
    id: 'payment-conditions',
    number: '02',
    title: 'Payment Conditions',
    summary: 'Accepted payment plans, online checkout security, and official receipts.',
    paragraphs: [
      'Mega Pacific offers two payment plans at checkout so homeowners and contractors can choose what works best for their project. All online payments are securely processed through PayPal.'
    ],
    bullets: [
      '50% Downpayment + 50% Remaining Balance: Pay 50% online via PayPal (PayPal Wallet or Visa / Mastercard) to confirm your order, then pay the remaining 50% in cash upon delivery or at store pick-up.',
      '100% Full Payment: Pay the full order amount upfront online via PayPal (PayPal Wallet or Visa / Mastercard).',
      'Orders proceed to cutting and preparation only after our Finance team verifies your payment.',
      'An Official Receipt is generated in your account once payment is confirmed.',
      'Mega Pacific does not collect or store your raw debit or credit card numbers. Card and wallet transactions are encrypted and handled directly by PayPal.'
    ]
  },
  {
    id: 'delivery-and-pickup',
    number: '03',
    title: 'Delivery & Store Pick-Up',
    summary: 'Requirements for smooth delivery or store pick-up in Imus City, Cavite.',
    paragraphs: [
      'You may choose either direct delivery to your project site or free store pick-up at our Imus City location (#379 Aguinaldo Highway, Anabu 1-C, Imus City, Cavite).'
    ],
    bullets: [
      'Delivery fees are calculated based on your delivery location and distance from our Imus City store.',
      'You must provide a complete, accurate delivery address and an active Philippine mobile number so our Logistics team can coordinate arrival.',
      'Please ensure you or an authorized representative is present to receive the materials, inspect item counts and lengths, and settle any remaining 50% balance upon handover.',
      'For Store Pick-Up, please wait for the "Ready for Pick-Up" update in your Order History or notifications before coming to the store.',
      'Any visible damage, missing items, or wrong lengths must be reported immediately during delivery handover or store pick-up.'
    ]
  },
  {
    id: 'cancellations-and-refunds',
    number: '04',
    title: 'Cancellations & Refund Policy',
    summary: 'Non-refundable rule upon Sales approval, PayPal fee deduction, and 3–5 business days refund turnaround.',
    callout: {
      tone: 'warning',
      title: 'Important: Paid Amount Becomes Non-Refundable Once Sales Approves Your Order',
      description:
        'Once our Sales staff approves your order, the amount you paid (50% downpayment or full payment) becomes strictly non-refundable and the order can no longer be canceled, as your custom-cut roofing and steel materials are confirmed for preparation. For eligible refund requests submitted before Sales approval, PayPal’s processing fee (3.9% + ₱15.00) is non-refundable and deducted from the refunded amount. Exceptions apply only if Mega Pacific supplied damaged, defective, or incorrect materials.'
    },
    paragraphs: [
      'If you need to cancel an order, please submit your refund request right away while your order is still pending and before our Sales staff approves it. All eligible refund requests are reviewed by Sales and verified by our Finance team.'
    ],
    bullets: [
      'Refund requests can only be approved within the same day the order was placed, while the order is still pending review and before our Sales staff approves it.',
      'Once our Sales staff approves your order, the paid amount (50% downpayment or 100% full payment) is non-refundable and the order cannot be canceled for change of mind or customer measurement errors.',
      'For eligible PayPal refunds requested before Sales approval, PayPal does not return its transaction processing fee (3.9% + ₱15.00), so your refund returns the exact net payment received by Mega Pacific.',
      'Approved refunds are processed within 3–5 business days after Finance verification, returned through your original payment method or coordinated directly with you.',
      'For verified defective, damaged, or wrong items supplied by Mega Pacific, contact Customer Support immediately with clear photos so our team can arrange a replacement or refund.'
    ]
  },
  {
    id: 'account-responsibility',
    number: '05',
    title: 'Customer Account & Fair Use',
    summary: 'Keeping your login secure and providing truthful account details.',
    paragraphs: [
      'To order online, track deliveries, and receive official receipts, you must create a customer account using a valid email address verified through a one-time passcode (OTP).'
    ],
    bullets: [
      'Keep your account password confidential and do not share your login credentials with others.',
      'Provide truthful contact numbers, recipient names, and delivery addresses to avoid failed deliveries.',
      'Mega Pacific reserves the right to pause or restrict accounts involved in fraudulent payment claims, abusive support conduct, or repeated fake orders.'
    ]
  }
];

export const PRIVACY_SECTIONS = [
  {
    id: 'privacy-overview',
    number: '01',
    title: 'Our Commitment to Your Data Privacy (RA 10173)',
    summary: 'How Mega Pacific protects your personal information under Philippine law.',
    callout: {
      tone: 'info',
      title: 'Compliant with the Philippine Data Privacy Act of 2012 (Republic Act No. 10173)',
      description:
        'Mega Pacific Metal and Steel Corp respects your privacy and collects only the personal information necessary to verify your account, prepare your orders, deliver materials, and provide customer support.'
    },
    paragraphs: [
      'This Privacy Policy explains what personal details you enter into the Mega Pacific online ordering system, why we need them, how we keep them safe, and the rights you have over your own data.'
    ]
  },
  {
    id: 'data-we-collect',
    number: '02',
    title: 'Personal Information We Collect',
    summary: 'Details you provide when registering, ordering, or messaging support.',
    paragraphs: [
      'We only collect information that you directly provide while using our website or placing an order:'
    ],
    bullets: [
      'Account Details: Full name, email address, encrypted password, and optional profile photo.',
      'Delivery & Contact Information: Saved delivery addresses (street, barangay, city/municipality, province, ZIP code) and your Philippine mobile number.',
      'Order & Payment Records: Product specifications, custom cut lengths, order history, payment plan chosen, PayPal transaction references, and uploaded payment proofs when applicable.',
      'Customer Support & Reviews: Messages sent through Customer Support, product reviews, and refund or account deletion requests.'
    ]
  },
  {
    id: 'how-we-use-data',
    number: '03',
    title: 'How We Use Your Information',
    summary: 'Every piece of data serves a clear operational purpose.',
    paragraphs: [
      'Your personal data is strictly used to run your orders smoothly and keep your account secure:'
    ],
    bullets: [
      'Verify your identity during registration and password resets using email OTP codes.',
      'Confirm payments, issue Official Receipts, and process eligible refunds within 3–5 business days.',
      'Prepare your custom-cut steel and roofing materials accurately.',
      'Coordinate delivery routes, arrival updates, or Store Pick-Up readiness with our Logistics team.',
      'Send order status notifications and respond to your questions through Customer Support.'
    ]
  },
  {
    id: 'data-sharing-and-security',
    number: '04',
    title: 'How We Protect & Share Your Data',
    summary: 'Strict internal access controls and zero selling of customer data.',
    paragraphs: [
      'We do not sell, rent, or trade your personal details (ex. your phone number, email, or delivery address) to third-party marketers or outside companies.'
    ],
    bullets: [
      'Role-Based Staff Access: Only authorized Mega Pacific staff (Sales, Finance, Logistics, and Admin) can view the details needed for their role (ex. Logistics sees your delivery address and mobile number to deliver your order).',
      'Secure Online Payments: Online payments go directly through PayPal encrypted checkout. Mega Pacific never stores your raw debit or credit card numbers.',
      'Password & Session Protection: Account passwords are encrypted before storage, and account actions require authenticated sessions.',
      'Legal Compliance: Information may only be disclosed when required by Philippine law or a valid government/court order.'
    ]
  },
  {
    id: 'your-privacy-rights',
    number: '05',
    title: 'Your Privacy Rights & Account Deletion',
    summary: 'How to update your personal data or request permanent account removal.',
    paragraphs: [
      'Under the Data Privacy Act of 2012, you remain in control of your personal information stored in our system.'
    ],
    bullets: [
      'Access & Correction: You can view and edit your contact number, saved delivery addresses, and profile photo anytime from My Account.',
      'Account Deletion Request: You may request deletion of your customer account directly in My Account. Our Admin team reviews and approves requests once there are no active deliveries, unpaid balances, or pending refund requests.',
      'Record Retention: Certain completed transaction and receipt records may be retained securely as required by Philippine tax and accounting regulations, even after an account is deactivated.',
      'Privacy Questions: You may contact us anytime at megapacificmetal@gmail.com or (046) 416 9217 for any privacy concern or data request.'
    ]
  }
];
