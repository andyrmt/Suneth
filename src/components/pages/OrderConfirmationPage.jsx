import { useTranslation } from "react-i18next";
import { Link, useLocation, useSearchParams } from "react-router-dom";

import { useAuth } from "../../context/useAuth";
import { formatAddress, formatDate, formatMoney } from "../profile/profileUtils";

function CheckIcon() {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
    );
}

/* Page affichée juste après « Passer à la commande » : /commande/confirmation?ref=CMD-... */
export default function OrderConfirmationPage() {
    const { t, i18n } = useTranslation();
    const { user } = useAuth();
    const location = useLocation();
    const [params] = useSearchParams();

    const lang = i18n.resolvedLanguage || "fr";
    const o = (key, options) => t(`orderPage.${key}`, options);

    /* La commande vient de la navigation ; sinon on la retrouve dans le profil */
    const ref = params.get("ref");
    const order =
        location.state?.order ||
        (user?.orders || []).find((item) => item.ref === ref) ||
        null;

    if (!order) {
        return (
            <div className="shop pd">
                <div className="pd-wrap">
                    <div className="pd-missing">
                        <h1>{o("notFoundTitle")}</h1>
                        <p>{o("notFoundText")}</p>

                        <Link className="pd-btn is-primary" to="/profil#commandes">
                            {o("viewOrders")}
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    const firstName = String(user?.name || "").trim().split(/\s+/)[0];

    return (
        <div className="shop pd oc">
            <div className="pd-wrap">
                <div className="oc-card" role="status">
                    <span className="oc-icon" aria-hidden="true">
                        <CheckIcon />
                    </span>

                    <h1>{o("title")}</h1>
                    <p className="oc-text">{o("text", { name: firstName })}</p>

                    <div className="oc-ref">
                        <div>
                            <small>{o("refLabel")}</small>
                            <strong>{order.ref}</strong>
                        </div>

                        <div>
                            <small>{o("dateLabel")}</small>
                            <strong>{formatDate(order.createdAt, lang)}</strong>
                        </div>
                    </div>

                    <ul className="oc-lines">
                        {(order.items || []).map((line) => (
                            <li key={line.id}>
                                <span>
                                    {line.quantity} × {line.name}
                                </span>
                                <b>{formatMoney(line.price * line.quantity, lang)}</b>
                            </li>
                        ))}
                    </ul>

                    {order.delivery && (
                        <dl className="oc-delivery">
                            <div>
                                <dt>{o("deliveryMode")}</dt>
                                <dd>{t(`checkout.modes.${order.delivery.mode}.name`)}</dd>
                            </div>

                            {order.delivery.address && (
                                <div>
                                    <dt>{o("deliveryAddress")}</dt>
                                    <dd>{formatAddress(order.delivery.address)}</dd>
                                </div>
                            )}

                            {order.payment && (
                                <div>
                                    <dt>{o("paymentLabel")}</dt>
                                    <dd>
                                        {t(
                                            order.payment.method === "cod" && order.delivery.mode === "pickup"
                                                ? "payment.methods.cod.namePickup"
                                                : `payment.methods.${order.payment.method}.name`
                                        )}
                                    </dd>
                                </div>
                            )}

                            <div>
                                <dt>{o("deliveryFee")}</dt>
                                <dd>
                                    {order.delivery.fee === 0
                                        ? t("checkout.free")
                                        : formatMoney(order.delivery.fee, lang)}
                                </dd>
                            </div>
                        </dl>
                    )}

                    <p className="oc-total">
                        <span>{o("total")}</span>
                        <strong>{formatMoney(order.total, lang)}</strong>
                    </p>

                    <h2>{o("nextTitle")}</h2>

                    <ol className="oc-steps">
                        <li>{o("n1")}</li>
                        <li>{o(order.payment ? `payNote.${order.payment.method}` : "n2")}</li>
                        <li>{o("n3")}</li>
                    </ol>

                    <div className="oc-actions">
                        <Link className="pd-btn is-primary" to="/profil#commandes">
                            {o("viewOrders")}
                        </Link>

                        <Link className="pd-btn is-outline" to="/produits">
                            {o("continue")}
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}