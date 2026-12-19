/*
 * Squelette de la page Profil, affiché pendant la vérification de la session.
 * Il reprend la même structure que ProfilePage (bandeau, menu, cartes)
 * pour que la page ne « saute » pas quand le vrai contenu arrive.
 */
const MENU_ITEMS = 8;
const FIELDS = 4;

function Block({ width = "100%", height = 16, dark = false, round = false }) {
  return (
    <span
      className={`sk-block${dark ? " sk-block-dark" : ""}`}
      style={{
        width,
        height,
        borderRadius: round ? "50%" : undefined,
      }}
      aria-hidden="true"
    />
  );
}

export default function ProfileSkeleton() {
  return (
    <div className="pf" aria-busy="true">
      <section className="pf-hero pf-hero-slim">
        <div className="container">
          <Block width={220} height={36} dark />
        </div>
      </section>

      <div className="container pf-layout">
        <aside className="pf-side" aria-hidden="true">
          <div className="pf-user">
            <Block width={72} height={72} round />
            <Block width="70%" height={18} />
            <Block width="85%" height={14} />
            <Block width={90} height={22} />
          </div>

          <div className="pf-menu">
            {Array.from({ length: MENU_ITEMS }, (_, index) => (
              <Block key={index} height={40} />
            ))}
          </div>
        </aside>

        <div className="pf-content" aria-hidden="true">
          <section className="pf-card">
            <Block width="45%" height={26} />
            <Block width="80%" height={16} />

            <div className="pf-stats">
              {Array.from({ length: 3 }, (_, index) => (
                <Block key={index} height={78} />
              ))}
            </div>
          </section>

          <section className="pf-card">
            <Block width="35%" height={22} />

            <div className="pf-grid">
              {Array.from({ length: FIELDS }, (_, index) => (
                <div className="auth-field" key={index}>
                  <Block width="40%" height={14} />
                  <Block height={46} />
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
