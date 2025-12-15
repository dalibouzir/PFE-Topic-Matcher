'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

type PrefillResponse = {
  fullName: string | null;
  phone: string | null;
  email: string | null;
  portfolio: string | null;
  linkedin: string | null;
};

type AnalyzeResponse = {
  recipientEmail: string | null;
  top3: Array<{
    rank: number;
    title: string;
    track?: string | null;
    duration?: string | null;
    location?: string | null;
    score: number;
    whyFit: string[];
    risks: string[];
    pitchAngle: string;
  }>;
  email: {
    subject: string;
    body: string;
  };
};

export default function HomePage() {
  const [currentStep, setCurrentStep] = useState(1);
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [pfeFile, setPfeFile] = useState<File | null>(null);
  const [analyzeData, setAnalyzeData] = useState<AnalyzeResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedRisks, setExpandedRisks] = useState<Record<number, boolean>>({});
  const [animatedScores, setAnimatedScores] = useState<Record<number, number>>({});
  const [copySuccess, setCopySuccess] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    portfolio: '',
    linkedin: '',
  });

  const resultsRef = useRef<HTMLDivElement>(null);

  const handlePrefill = async () => {
    if (!cvFile) return;

    setLoading(true);
    setError(null);

    try {
      const data = new FormData();
      data.append('cv', cvFile);

      const response = await fetch('/api/prefill', {
        method: 'POST',
        body: data,
      });

      if (response.ok) {
        const result = await response.json();
        setFormData({
          fullName: result.fullName || '',
          phone: result.phone || '',
          email: result.email || '',
          portfolio: result.portfolio || '',
          linkedin: result.linkedin || '',
        });
      }
    } catch (err) {
      console.error('Prefill failed:', err);
      setError('Échec de l\'extraction du CV');
    } finally {
      setLoading(false);
    }
  };

  // Auto-prefill from CV (removed - now manual trigger)
  // useEffect(() => {
  //   if (cvFile && !formData.fullName) {
  //     handlePrefill();
  //   }
  //   // eslint-disable-next-line react-hooks/exhaustive-deps
  // }, [cvFile]);

  // Animate scores
  useEffect(() => {
    if (analyzeData) {
      analyzeData.top3.forEach((project) => {
        let current = 0;
        const target = project.score;
        const increment = target / 30;
        const timer = setInterval(() => {
          current += increment;
          if (current >= target) {
            current = target;
            clearInterval(timer);
          }
          setAnimatedScores((prev) => ({ ...prev, [project.rank]: current }));
        }, 16);
      });
    }
  }, [analyzeData]);

  const handleAnalyze = async () => {
    if (!cvFile || !pfeFile) {
      setError('Veuillez télécharger les deux fichiers PDF');
      return;
    }

    if (!formData.fullName || !formData.phone || !formData.email || !formData.portfolio) {
      setError('Veuillez remplir tous les champs obligatoires');
      return;
    }

    setLoading(true);
    setError(null);
    setCurrentStep(3);

    try {
      const data = new FormData();
      data.append('cv', cvFile);
      data.append('pfe', pfeFile);
      data.append('fullName', formData.fullName);
      data.append('phone', formData.phone);
      data.append('email', formData.email);
      data.append('portfolio', formData.portfolio);
      if (formData.linkedin) {
        data.append('linkedin', formData.linkedin);
      }

      const response = await fetch('/api/analyze', {
        method: 'POST',
        body: data,
      });

      if (!response.ok) {
        throw new Error('Échec de l\'analyse');
      }

      const result = await response.json();
      setAnalyzeData(result);
      
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 300);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Échec de l\'analyse');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    setCopySuccess(type);
    setTimeout(() => setCopySuccess(null), 2000);
  };

  const handleSendEmail = () => {
    if (!analyzeData) return;
    
    const subject = encodeURIComponent(analyzeData.email.subject);
    const body = encodeURIComponent(analyzeData.email.body + '\n\n[N\'oubliez pas de joindre votre CV]');
    const recipient = analyzeData.recipientEmail || '';
    
    window.open(`https://mail.google.com/mail/?view=cm&fs=1&to=${recipient}&su=${subject}&body=${body}`, '_blank');
  };

  const downloadCV = () => {
    if (cvFile) {
      const url = URL.createObjectURL(cvFile);
      const a = document.createElement('a');
      a.href = url;
      a.download = cvFile.name;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-gray-400 mb-1">PFE FASTLANE</p>
              <h1 className="text-2xl font-bold text-gray-900">
                Analyse ton PFE et envoie une candidature prête à copier-coller
              </h1>
            </div>
            {analyzeData && (
              <button
                onClick={downloadCV}
                className="text-sm text-blue-600 hover:text-blue-700 underline"
              >
                Télécharger CV
              </button>
            )}
          </div>
          <p className="text-sm text-gray-500 mb-8">
            Télécharge ton CV et le livre PFE (séquence PDF), laisse l'IA extraire tes infos, puis génère un email en français {' '}
            en mentionnant uniquement les sujets existants dans le livre PFE — pas d'hallucinations.
          </p>

          {/* Stepper */}
          <div className="flex items-center gap-3">
            {[
              { num: 1, label: 'Profil' },
              { num: 2, label: 'Pièces jointes' },
              { num: 3, label: 'Analyser & Envoyer' }
            ].map((step, idx) => (
              <div key={step.num} className="flex items-center gap-3">
                <button
                  onClick={() => setCurrentStep(step.num)}
                  className={`flex items-center gap-3 transition-all ${
                    currentStep === step.num
                      ? 'opacity-100'
                      : currentStep > step.num
                      ? 'opacity-70'
                      : 'opacity-40'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
                      currentStep === step.num
                        ? 'bg-blue-600 text-white'
                        : currentStep > step.num
                        ? 'bg-green-500 text-white'
                        : 'bg-gray-200 text-gray-500'
                    }`}
                  >
                    {currentStep > step.num ? '✓' : step.num}
                  </div>
                  <span className={`text-sm font-medium ${
                    currentStep === step.num ? 'text-gray-900' : 'text-gray-500'
                  }`}>
                    {step.label}
                  </span>
                </button>
                {idx < 2 && (
                  <div className={`h-px w-12 transition-colors ${
                    currentStep > step.num ? 'bg-green-500' : 'bg-gray-300'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-6 py-8">
        <AnimatePresence mode="wait">
          {/* Step 1: Profile */}
          {currentStep === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-sm">
                <h2 className="text-lg font-semibold text-gray-900 mb-1">
                  Étape 1 · Profil
                </h2>
                <p className="text-sm text-gray-500 mb-6">
                  Télécharge ton CV pour remplir automatiquement tes coordonnées, ou remplis-les manuellement.
                </p>

                {/* CV Upload for Prefill */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    CV (PDF) - Extraction automatique
                  </label>
                  <div className="relative">
                    <input
                      type="file"
                      accept=".pdf"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        setCvFile(file);
                        if (file) {
                          handlePrefill();
                        }
                      }}
                      className="hidden"
                      id="cv-upload-step1"
                    />
                    <label
                      htmlFor="cv-upload-step1"
                      className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-blue-300 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-colors bg-blue-50/30"
                    >
                      {cvFile ? (
                        <div className="text-center">
                          <div className="text-2xl mb-1">✓</div>
                          <p className="text-sm font-medium text-gray-900">{cvFile.name}</p>
                          <p className="text-xs text-gray-500 mt-1">
                            {(cvFile.size / 1024).toFixed(1)} KB · Infos extraites
                          </p>
                        </div>
                      ) : (
                        <div className="text-center">
                          <div className="text-2xl mb-1">📄</div>
                          <p className="text-sm text-blue-600 font-medium">Télécharger CV pour pré-remplir</p>
                          <p className="text-xs text-gray-400 mt-1">PDF · &lt;2 MB · Extraction automatique</p>
                        </div>
                      )}
                    </label>
                  </div>
                </div>

                {loading && (
                  <div className="mb-6 flex items-center gap-3 text-sm text-blue-600">
                    <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                    <span>Extraction des informations du CV...</span>
                  </div>
                )}

                <div className="grid gap-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nom complet
                    </label>
                    <input
                      type="text"
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="mohamed ali bouzir"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Téléphone
                      </label>
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="+216 90008892"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Email
                      </label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="bouzirbs@gmail.com"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Portfolio / GitHub / Site
                    </label>
                    <input
                      type="url"
                      value={formData.portfolio}
                      onChange={(e) => setFormData({ ...formData, portfolio: e.target.value })}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="https://dali.argh1.com/url-or-app/"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      LinkedIn (optionnel)
                    </label>
                    <input
                      type="url"
                      value={formData.linkedin}
                      onChange={(e) => setFormData({ ...formData, linkedin: e.target.value })}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="https://www.linkedin.com/in/..."
                    />
                  </div>
                </div>

                <button
                  onClick={() => setCurrentStep(2)}
                  disabled={!formData.fullName || !formData.phone || !formData.email || !formData.portfolio}
                  className="mt-6 w-full bg-blue-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                >
                  Suivant
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 2: File Upload */}
          {currentStep === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-sm">
                <h2 className="text-lg font-semibold text-gray-900 mb-1">
                  Étape 2 · Téléversement
                </h2>
                <p className="text-sm text-gray-500 mb-6">
                  Dépose tes 2 fichiers (PDF séquence chacun). Nous extrairons le texte en mémoire (aucun stockage).
                </p>

                <div className="grid gap-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      CV (PDF) (max.)
                    </label>
                    <div className="relative">
                    {cvFile ? (
                      <div className="flex items-center justify-center w-full h-32 border-2 border-green-300 rounded-lg bg-green-50">
                        <div className="text-center">
                          <div className="text-3xl mb-1">✓</div>
                          <p className="text-sm font-medium text-gray-900">{cvFile.name}</p>
                          <p className="text-xs text-gray-500 mt-1">
                            {(cvFile.size / 1024).toFixed(1)} KB · Déjà téléchargé à l'étape 1
                          </p>
                        </div>
                      </div>
                    ) : (
                      <>
                        <input
                          type="file"
                          accept=".pdf"
                          onChange={(e) => {
                            const file = e.target.files?.[0] || null;
                            setCvFile(file);
                          }}
                          className="hidden"
                          id="cv-upload"
                        />
                        <label
                          htmlFor="cv-upload"
                          className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-colors"
                        >
                          <div className="text-center">
                            <p className="text-sm text-gray-600">Choisir CV (ou  J.Joost)</p>
                            <p className="text-xs text-gray-400 mt-1">PDF · &lt;2 MB max</p>
                          </div>
                        </label>
                      </>
                    )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Livre PFE (PDF · liste des sujets de stage)
                    </label>
                    <div className="relative">
                      <input
                        type="file"
                        accept=".pdf"
                        onChange={(e) => setPfeFile(e.target.files?.[0] || null)}
                        className="hidden"
                        id="pfe-upload"
                      />
                      <label
                        htmlFor="pfe-upload"
                        className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-colors"
                      >
                        {pfeFile ? (
                          <div className="text-center">
                            <p className="text-sm font-medium text-gray-900">{pfeFile.name}</p>
                            <p className="text-xs text-gray-500 mt-1">
                              {(pfeFile.size / 1024).toFixed(1)} KB
                            </p>
                          </div>
                        ) : (
                          <div className="text-center">
                            <p className="text-sm text-gray-600">Choisir PFE Book · 2025 · <span className="text-gray-400">(ou glisser-déposer)</span></p>
                            <p className="text-xs text-gray-400 mt-1">PDF · &lt;12 MB</p>
                          </div>
                        )}
                      </label>
                    </div>
                  </div>
                </div>

                <p className="mt-4 text-xs text-gray-500">
                  Secure: aucun fichier stocké en BD ou sur-disque. On lit juste le buffer PDF en RAM pour en extraire les data. On calcule ensuite la
                  meilleure adéquation et on génère le diagnostic.
                </p>

                <div className="flex gap-3 mt-6">
                  <button
                    onClick={() => setCurrentStep(1)}
                    className="flex-1 bg-gray-100 text-gray-700 py-3 px-6 rounded-lg font-medium hover:bg-gray-200 transition-colors"
                  >
                    Retour
                  </button>
                  <button
                    onClick={handleAnalyze}
                    disabled={!cvFile || !pfeFile}
                    className="flex-1 bg-blue-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                  >
                    Analyser
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* Step 3: Results */}
          {currentStep === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              ref={resultsRef}
            >
              {loading ? (
                <div className="bg-white rounded-2xl border border-gray-200 p-12 shadow-sm">
                  <div className="flex flex-col items-center justify-center">
                    <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4" />
                    <p className="text-lg font-medium text-gray-900">Analyse en cours...</p>
                    <p className="text-sm text-gray-500 mt-2">Extraction des sujets et matching avec ton profil</p>
                  </div>
                </div>
              ) : analyzeData ? (
                <div className="space-y-6">
                  {/* Results Header */}
                  <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-sm">
                    <div className="flex items-start justify-between mb-6">
                      <div>
                        <h2 className="text-lg font-semibold text-gray-900 mb-1">Résultats</h2>
                        <p className="text-sm text-gray-500">
                          Top 3 sujets classés par pertinence  (score /10). C'est parès et tu peux copier-coller direct.
                        </p>
                      </div>
                      {analyzeData.recipientEmail && (
                        <div className="text-right">
                          <p className="text-xs text-gray-500 mb-1">Détecté dans le livre PFE :</p>
                          <p className="text-sm font-medium text-blue-600">{analyzeData.recipientEmail}</p>
                        </div>
                      )}
                    </div>

                    {/* Top 3 Projects */}
                    <div className="space-y-4">
                      {analyzeData.top3.map((project, idx) => (
                        <motion.div
                          key={project.rank}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.1 }}
                          className="border border-gray-200 rounded-xl p-6 hover:shadow-md transition-shadow"
                        >
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-2">
                                <span className="text-2xl font-bold text-gray-300">#{project.rank}</span>
                                <h3 className="text-lg font-semibold text-gray-900">{project.title}</h3>
                              </div>
                              <div className="flex flex-wrap gap-2 text-xs text-gray-600">
                                {project.track && (
                                  <span className="bg-purple-50 text-purple-700 px-2 py-1 rounded-full">
                                    {project.track}
                                  </span>
                                )}
                                {project.duration && (
                                  <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-full">
                                    {project.duration}
                                  </span>
                                )}
                                {project.location && (
                                  <span className="bg-green-50 text-green-700 px-2 py-1 rounded-full">
                                    {project.location}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-3xl font-bold text-blue-600">
                                {animatedScores[project.rank]?.toFixed(1) || project.score}
                              </div>
                              <div className="text-xs text-gray-500">/10</div>
                            </div>
                          </div>

                          <div className="space-y-3">
                            <div>
                              <p className="text-sm font-medium text-gray-700 mb-2">Pourquoi ça fit :</p>
                              <ul className="space-y-1">
                                {project.whyFit.map((reason, i) => (
                                  <li key={i} className="text-sm text-gray-600 flex gap-2">
                                    <span className="text-green-500">✓</span>
                                    <span>{reason}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            {project.risks.length > 0 && (
                              <div>
                                <button
                                  onClick={() =>
                                    setExpandedRisks((prev) => ({
                                      ...prev,
                                      [project.rank]: !prev[project.rank],
                                    }))
                                  }
                                  className="text-sm font-medium text-orange-600 hover:text-orange-700 flex items-center gap-1"
                                >
                                  <span>{expandedRisks[project.rank] ? '▼' : '▶'}</span>
                                  Risques / Points d'attention ({project.risks.length})
                                </button>
                                {expandedRisks[project.rank] && (
                                  <ul className="mt-2 space-y-1">
                                    {project.risks.map((risk, i) => (
                                      <li key={i} className="text-sm text-orange-700 flex gap-2">
                                        <span>⚠</span>
                                        <span>{risk}</span>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            )}

                            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                              <p className="text-xs font-medium text-yellow-800 mb-1">Angle / Pitch</p>
                              <p className="text-sm text-yellow-900">{project.pitchAngle}</p>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  {/* Email Section */}
                  <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-sm">
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">Email (prêt ?)</h3>
                    <p className="text-sm text-gray-500 mb-6">
                      Généré en français avec les 3 sujets cités + ton profil. Tu peux le copier-coller dans Gmail et  y joindre ton CV manuellement.
                    </p>

                    <div className="bg-gray-50 rounded-lg p-6 mb-4">
                      <div className="mb-4">
                        <p className="text-xs font-medium text-gray-500 mb-1">Objet :</p>
                        <p className="text-sm font-medium text-gray-900">{analyzeData.email.subject}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-gray-500 mb-2">Corps :</p>
                        <pre className="text-sm text-gray-800 whitespace-pre-wrap font-sans">
                          {analyzeData.email.body}
                        </pre>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <button
                        onClick={() => {
                          const fullEmail = `Objet: ${analyzeData.email.subject}\n\n${analyzeData.email.body}`;
                          copyToClipboard(fullEmail, 'email');
                        }}
                        className="flex-1 bg-gray-100 text-gray-700 py-3 px-6 rounded-lg font-medium hover:bg-gray-200 transition-colors flex items-center justify-center gap-2"
                      >
                        {copySuccess === 'email' ? '✓ Copié !' : 'Copier l\'email'}
                      </button>
                      <button
                        onClick={handleSendEmail}
                        className="flex-1 bg-blue-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                      >
                        Approuver & Envoyer via Gmail
                      </button>
                    </div>

                    <p className="mt-3 text-xs text-gray-500 text-center">
                      ⚠ N'oublie pas d'attacher ton CV manuellement dans Gmail avant d'envoyer
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      setCurrentStep(1);
                      setAnalyzeData(null);
                      setCvFile(null);
                      setPfeFile(null);
                    }}
                    className="w-full bg-gray-100 text-gray-700 py-3 px-6 rounded-lg font-medium hover:bg-gray-200 transition-colors"
                  >
                    Nouvelle analyse
                  </button>
                </div>
              ) : error ? (
                <div className="bg-white rounded-2xl border border-red-200 p-8 shadow-sm">
                  <div className="text-center">
                    <div className="text-4xl mb-4">❌</div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Erreur</h3>
                    <p className="text-sm text-red-600">{error}</p>
                    <button
                      onClick={() => {
                        setError(null);
                        setCurrentStep(2);
                      }}
                      className="mt-6 bg-blue-600 text-white py-2 px-6 rounded-lg font-medium hover:bg-blue-700 transition-colors"
                    >
                      Réessayer
                    </button>
                  </div>
                </div>
              ) : null}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Sticky Action Bar (only on results) */}
      {analyzeData && currentStep === 3 && (
        <motion.div
          initial={{ y: 100 }}
          animate={{ y: 0 }}
          className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg"
        >
          <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="text-sm text-gray-600">
              ✓ Analyse terminée · {analyzeData.top3.length} sujets trouvés
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  const results = analyzeData.top3
                    .map(
                      (p) =>
                        `#${p.rank} ${p.title} (${p.score}/10)\n${p.whyFit.join('\n')}\n\nAngle: ${p.pitchAngle}`
                    )
                    .join('\n\n---\n\n');
                  copyToClipboard(results, 'results');
                }}
                className="bg-gray-100 text-gray-700 py-2 px-4 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
              >
                {copySuccess === 'results' ? '✓' : 'Copier les résultats'}
              </button>
              <button
                onClick={() => {
                  const fullEmail = `Objet: ${analyzeData.email.subject}\n\n${analyzeData.email.body}`;
                  copyToClipboard(fullEmail, 'email-sticky');
                }}
                className="bg-gray-100 text-gray-700 py-2 px-4 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
              >
                {copySuccess === 'email-sticky' ? '✓' : 'Copier l\'email'}
              </button>
              <button
                onClick={handleSendEmail}
                className="bg-blue-600 text-white py-2 px-4 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
              >
                Approuver & Envoyer
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
