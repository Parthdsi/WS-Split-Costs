import { LineItem, Person, PersonSummary } from '../types/receipt';

export function calculateSplits(
  items: LineItem[],
  people: Person[],
  subtotal: number,
  tax: number,
  tip: number
): PersonSummary[] {
  const assignedSubtotal = items.reduce((sum, item) => {
    if (item.assignedTo.length > 0) {
      return sum + item.price * item.quantity;
    }
    return sum;
  }, 0);

  if (assignedSubtotal === 0) {
    return people.map((person) => ({
      person,
      items: [],
      itemsSubtotal: 0,
      taxShare: 0,
      tipShare: 0,
      total: 0,
    }));
  }

  return people.map((person) => {
    const personItems: { name: string; share: number }[] = [];
    let itemsSubtotal = 0;

    for (const item of items) {
      if (item.assignedTo.includes(person.id)) {
        const splitCount = item.assignedTo.length;
        const share = (item.price * item.quantity) / splitCount;
        personItems.push({ name: item.name, share });
        itemsSubtotal += share;
      }
    }

    const proportion = itemsSubtotal / assignedSubtotal;
    const taxShare = tax * proportion;
    const tipShare = tip * proportion;
    const total = itemsSubtotal + taxShare + tipShare;

    return {
      person,
      items: personItems,
      itemsSubtotal: round(itemsSubtotal),
      taxShare: round(taxShare),
      tipShare: round(tipShare),
      total: round(total),
    };
  });
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

export function formatCurrency(amount: number): string {
  return `$${amount.toFixed(2)}`;
}
