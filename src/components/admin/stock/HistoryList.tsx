import Link from "next/link";
import { REASONS, type Movement } from "@/lib/admin/inventory";
import { dateTime } from "@/components/admin/ui";

const REASON_TONE: Record<string, string> = {
  sale: "bg-emerald/12 text-emerald-deep",
  restock: "bg-cobalt/12 text-indigo",
  return: "bg-cobalt/12 text-indigo",
  damage: "bg-crimson/10 text-crimson",
  stocktake: "bg-gold/20 text-ink",
  adjustment: "bg-ink/8 text-ink",
  initial: "bg-ink/8 text-ink",
};

/** The stock history: who changed what, when and why. A table on wide screens, cards on phones. */
export function HistoryList({ rows, showPiece = true }: { rows: Movement[]; showPiece?: boolean }) {
  if (rows.length === 0) return <p className="py-8 text-ink-soft">No stock changes yet.</p>;
  const link = (m: Movement) =>
    m.orderId ? (
      <Link href={`/admin/orders/${m.orderId}`} className="text-link">
        Order #{m.orderNumber}
      </Link>
    ) : m.poId ? (
      <Link href={`/admin/stock/orders/${m.poId}`} className="text-link">
        PO {m.poNumber}
      </Link>
    ) : null;
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[40rem] text-left text-base">
        <thead className="border-b border-ink/15 text-sm text-ink-soft">
          <tr>
            <th scope="col" className="py-3 pr-4 font-medium">When</th>
            {showPiece && <th scope="col" className="py-3 pr-4 font-medium">Piece</th>}
            <th scope="col" className="py-3 pr-4 font-medium">Size</th>
            <th scope="col" className="py-3 pr-4 text-right font-medium">Change</th>
            <th scope="col" className="py-3 pr-4 text-right font-medium">Left</th>
            <th scope="col" className="py-3 pr-4 font-medium">Why</th>
            <th scope="col" className="py-3 font-medium">Who</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink/10">
          {rows.map((m) => (
            <tr key={m.id} className="align-top">
              <td className="py-3 pr-4 whitespace-nowrap text-ink-soft">{dateTime(m.at)}</td>
              {showPiece && (
                <td className="py-3 pr-4">
                  <Link href={`/admin/stock/piece/${m.productId}`} className="hover:underline">
                    {m.productName}
                  </Link>
                </td>
              )}
              <td className="py-3 pr-4">{m.size}</td>
              <td className={`py-3 pr-4 text-right font-medium tabular-nums ${m.change > 0 ? "text-emerald-deep" : "text-crimson"}`}>
                {m.change > 0 ? `+${m.change}` : m.change}
              </td>
              <td className="py-3 pr-4 text-right tabular-nums">{m.stockAfter}</td>
              <td className="py-3 pr-4">
                <span className={`inline-block px-2 py-0.5 text-sm font-medium ${REASON_TONE[m.reason] ?? ""}`}>{REASONS[m.reason] ?? m.reason}</span>
                {(link(m) || m.note) && (
                  <span className="mt-1 block text-sm text-ink-soft">
                    {link(m)}
                    {link(m) && m.note && " · "}
                    {m.note}
                  </span>
                )}
              </td>
              <td className="py-3 text-ink-soft">{m.who}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
