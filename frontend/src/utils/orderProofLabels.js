// Helper to build plain-English proof labels based on delivery method and payment plan
export const isOrderPartial50Plan = (order) =>
  Boolean(
    order?.isPending50Payment ||
      order?.paymentSummary?.isPending50Payment ||
      String(order?.paymentStatus || '').toLowerCase().includes('50%') ||
      String(order?.paymentMode || '').toLowerCase().includes('50%') ||
      String(order?.paymentMode || '').toLowerCase().includes('cash on delivery')
  );

export const getOrderProofCopy = (order) => {
  const isPickup = String(order?.fulfillmentType || '').trim().toLowerCase() === 'pickup';
  const isPartial50Plan = isOrderPartial50Plan(order);

  if (isPartial50Plan) {
    if (isPickup) {
      return {
        heading: 'Pick-up & Final Payment Proof Recorded',
        shortBadge: 'Payment & Pick-up Proof',
        receiptHeading: 'Pick-up & Final Payment Proof Attached',
        customerHeading: 'Pick-up & Final Payment Proof Attached',
        customerHint: 'Tap image to view the pick-up and payment proof uploaded by Logistics.'
      };
    }

    return {
      heading: 'Delivery & Final Payment Proof Recorded',
      shortBadge: 'Payment & Delivery Proof',
      receiptHeading: 'Delivery & Final Payment Proof Attached',
      customerHeading: 'Delivery & Final Payment Proof Attached',
      customerHint: 'Tap image to view the delivery and payment proof uploaded by Logistics.'
    };
  }

  if (isPickup) {
    return {
      heading: 'Proof of Store Pick-up Recorded',
      shortBadge: 'Pick-up Proof',
      receiptHeading: 'Proof of Store Pick-up Attached',
      customerHeading: 'Proof of Pick-up Attached',
      customerHint: 'Tap image to view the store pick-up photo proof uploaded by Logistics.'
    };
  }

  return {
    heading: 'Proof of Delivery Receipt Recorded',
    shortBadge: 'Delivery Proof',
    receiptHeading: 'Proof of Delivery Receipt Attached',
    customerHeading: 'Proof of Delivery Attached',
    customerHint: 'Tap image to view the delivery receipt or photo proof uploaded by Logistics.'
  };
};
