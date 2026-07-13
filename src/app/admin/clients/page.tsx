import Link from "next/link";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { BookingStatus } from "@/generated/prisma/enums";

export const metadata = { title: "Clients — Admin" };

export default async function ClientsPage() {
  const customers = await db.customer.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      bookings: { select: { price: true, status: true } },
      _count: { select: { bookings: true } },
    },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Clients ({customers.length})</h1>

      {customers.length === 0 ? (
        <div className="bg-card rounded-2xl p-10 text-center text-muted">
          Aucun client pour le moment.
        </div>
      ) : (
        <div className="bg-card rounded-2xl shadow-sm divide-y divide-border">
          {customers.map((c) => {
            const spent = c.bookings
              .filter((b) => b.status === BookingStatus.DONE)
              .reduce((s, b) => s + b.price, 0);
            return (
              <Link
                key={c.id}
                href={`/admin/clients/${c.id}`}
                className="flex items-center justify-between px-4 py-3 hover:bg-muted-bg transition"
              >
                <div>
                  <div className="font-semibold">
                    {c.firstName} {c.lastName ?? ""}
                  </div>
                  <div className="text-sm text-muted">
                    {c.phone}
                    {c.email ? ` · ${c.email}` : ""}
                  </div>
                </div>
                <div className="text-right text-sm">
                  <div className="text-muted">{c._count.bookings} RDV</div>
                  <div className="font-semibold">{formatPrice(spent)}</div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
