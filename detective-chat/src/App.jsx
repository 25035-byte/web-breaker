import DetectiveChat from './components/DetectiveChat.jsx';

export default function App() {
  return (
    <main className="demo-page">
      <span className="demo-blob demo-blob-violet" aria-hidden="true" />
      <span className="demo-blob demo-blob-cyan" aria-hidden="true" />
      <span className="demo-blob demo-blob-coral" aria-hidden="true" />
      <span className="demo-blob demo-blob-yellow" aria-hidden="true" />

      <div className="demo-layout">
        <aside className="demo-intro">
          <p className="demo-eyebrow">Nuit de l’Info · Deliwrapp & Co · CESI Lyon</p>
          <h1>
            To IA
            <span>or not to BE</span>
          </h1>
          <p className="demo-description">
            Un interrogatoire de cinq à huit réponses pour démasquer la machine qui se
            cache peut-être derrière vous.
          </p>
          <div className="demo-tags" aria-label="Caractéristiques">
            <span>FR / EN</span>
            <span>5–8 réponses</span>
            <span>Verdict coloré</span>
          </div>
          <p className="demo-note">Démonstration · détective simulé en local</p>
        </aside>

        <DetectiveChat
          defaultLang="fr"
          minAnswers={5}
          maxAnswers={8}
          onVerdict={(verdict) => console.info('[detective] verdict', verdict)}
        />
      </div>
    </main>
  );
}
