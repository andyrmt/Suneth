/* Champ de formulaire : étiquette, aide et message d'erreur */
export function Field({ id, label, error, help, wide = false, children }) {
    return (
        <div className={`auth-field${wide ? " pf-wide" : ""}`}>
            <label htmlFor={id}>{label}</label>

            {children}

            {help && !error && <span className="pf-help">{help}</span>}

            {error && <span className="auth-error-text">{error}</span>}
        </div>
    );
}

/* Interrupteur avec titre et description */
export function Toggle({ id, checked, onChange, label, description, disabled = false }) {
    return (
        <div className="pf-toggle-row">
            <div>
                <strong id={`${id}-label`}>{label}</strong>

                {description && <p id={`${id}-text`}>{description}</p>}
            </div>

            <button
                id={id}
                type="button"
                role="switch"
                className="pf-toggle"
                aria-checked={checked}
                aria-labelledby={`${id}-label`}
                aria-describedby={description ? `${id}-text` : undefined}
                disabled={disabled}
                onClick={() => onChange(!checked)}
            >
                <span aria-hidden="true" />
            </button>
        </div>
    );
}
