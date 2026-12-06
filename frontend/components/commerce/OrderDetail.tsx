import type { Order } from '../../lib/commerce/model';
import { money } from '../../lib/commerce/model';

export default function OrderDetail({ order }: { order: Order }) {
  return (
    <div className="grid gap-6 py-4 md:grid-cols-2">
      <div>
        <h3 className="font-semibold">Items and payment</h3>
        <ul className="my-3 divide-y divide-white/15 border-y border-white/15">
          {order.lines.map(line => <li key={line.sku} className="flex justify-between gap-3 py-2 text-sm">
            <span>{line.name} · {line.pack} × {line.quantity}</span><span>{money(line.price * line.quantity)}</span>
          </li>)}
        </ul>
        <dl className="grid gap-1 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(order.subtotal)}</dd></div>
          <div className="flex justify-between"><dt>Shipping</dt><dd>{money(order.shipping)}</dd></div>
          <div className="flex justify-between"><dt>Tax</dt><dd>{money(order.tax)}</dd></div>
          <div className="flex justify-between font-semibold"><dt>Total</dt><dd>{money(order.total)}</dd></div>
          {!!order.refunded && <div className="flex justify-between"><dt>Refunded</dt><dd>{money(order.refunded)}</dd></div>}
        </dl>
        <p className="mt-3 text-sm">Payment · {order.payment}</p>
      </div>
      <div>
        <h3 className="font-semibold">Delivery · {order.delivery}</h3>
        <address className="mt-2 text-sm not-italic text-white/75">
          {order.address.name}<br />{order.address.street}<br />{order.address.city}, {order.address.region} {order.address.postal}
        </address>
        {order.tracking && <p className="mt-3 text-sm">{order.tracking.carrier} · {order.tracking.number}{order.tracking.estimate && ' · Est. ' + order.tracking.estimate}</p>}
        <ol className="mt-3 space-y-2 border-l border-white/25 pl-4 text-sm text-white/75">
          {order.timeline.map((event, index) => <li key={event.date + index}>
            <time dateTime={event.date}>{event.date.slice(0, 10)}</time> · {event.label}
          </li>)}
        </ol>
        {order.returnStatus && <p className="mt-3 text-sm">Return · {order.returnStatus}</p>}
      </div>
    </div>
  );
}
