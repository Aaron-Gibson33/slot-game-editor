import { useState, type ChangeEvent } from "react"
import { Check, Clapperboard, Download, Grid2X2, Plus, Save, Settings2, Sparkles, Target, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { gameSpecSchema } from "@/features/game-editor/schemas/gameSpecSchema"
import type { GameSpec, ReelSetSpec, SceneSpec, SymbolSpec, WinCheckSpec } from "@/features/game-editor/types/gameSpec"

const symbols: SymbolSpec[] = [
  { id: "cherry", name: "Cherry", category: "low" },
  { id: "lemon", name: "Lemon", category: "low" },
  { id: "bell", name: "Bell", category: "high" },
  { id: "wild", name: "Wild", category: "special" },
]

const initialReelSets: ReelSetSpec[] = [
  { id: "base-reels", name: "Base game reels", layout: { reels: 5, rows: 3 }, symbols: [{ symbolId: "cherry", weight: 30 }, { symbolId: "lemon", weight: 25 }, { symbolId: "bell", weight: 15 }, { symbolId: "wild", weight: 5 }] },
  { id: "feature-reels", name: "Free spins reels", layout: { reels: 5, rows: 4 }, symbols: [{ symbolId: "cherry", weight: 20 }, { symbolId: "lemon", weight: 15 }, { symbolId: "bell", weight: 20 }, { symbolId: "wild", weight: 12 }] },
]

const initialScenes: SceneSpec[] = [
  { id: "base-game", name: "Base game", type: "base-game", reelSetId: "base-reels" },
  { id: "free-spins", name: "Free spins", type: "feature", reelSetId: "feature-reels" },
]

const initialWinChecks: WinCheckSpec[] = [
  { id: "line-win", sceneId: "base-game", name: "Standard line win", pattern: "payline", minimumMatch: 3, payout: 10 },
  { id: "feature-scatter", sceneId: "free-spins", name: "Feature scatter", pattern: "scatter", minimumMatch: 3, payout: 20 },
]

const categoryStyle: Record<SymbolSpec["category"], string> = {
  low: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  high: "bg-violet-50 text-violet-700 ring-violet-600/20",
  special: "bg-amber-50 text-amber-700 ring-amber-600/20",
}

function NumberField({ value, onChange, min = 0 }: { value: number; onChange: (value: number) => void; min?: number }) {
  return <Input type="number" min={min} value={value} onChange={(event) => onChange(Number(event.target.value))} />
}

function ScenePicker({ scenes, activeSceneId, onChange }: { scenes: SceneSpec[]; activeSceneId: string; onChange: (id: string) => void }) {
  return <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
    <span className="text-sm font-medium">Editing scene</span>
    <select aria-label="Active scene" value={activeSceneId} onChange={(event) => onChange(event.target.value)} className="h-8 min-w-48 rounded-lg border border-slate-200 bg-white px-2 text-sm">
      {scenes.map((scene) => <option key={scene.id} value={scene.id}>{scene.name} · {scene.type === "base-game" ? "Base game" : "Feature"}</option>)}
    </select>
    <span className="text-xs text-slate-500">Changes apply only to this scene's linked configuration.</span>
  </div>
}

export function GameEditor() {
  const [gameName, setGameName] = useState("Neon Fortune")
  const [theme, setTheme] = useState("Retro arcade")
  const [reelSets, setReelSets] = useState(initialReelSets)
  const [scenes, setScenes] = useState(initialScenes)
  const [winChecks, setWinChecks] = useState(initialWinChecks)
  const [activeSceneId, setActiveSceneId] = useState("base-game")
  const [saved, setSaved] = useState(false)

  const activeScene = scenes.find((scene) => scene.id === activeSceneId) ?? scenes[0]
  const activeReelSet = reelSets.find((reelSet) => reelSet.id === activeScene.reelSetId) ?? reelSets[0]
  const activeRules = winChecks.filter((rule) => rule.sceneId === activeScene.id)
  const markDirty = () => setSaved(false)
  const inputChange = (setter: (value: string) => void) => (event: ChangeEvent<HTMLInputElement>) => { setter(event.target.value); markDirty() }
  const updateScene = (id: string, update: Partial<SceneSpec>) => setScenes((items) => items.map((item) => item.id === id ? { ...item, ...update } : item))
  const updateReelSet = (id: string, update: Partial<ReelSetSpec>) => setReelSets((items) => items.map((item) => item.id === id ? { ...item, ...update } : item))
  const updateRule = (id: string, update: Partial<WinCheckSpec>) => setWinChecks((items) => items.map((item) => item.id === id ? { ...item, ...update } : item))

  const downloadSpec = () => {
    const spec: GameSpec = {
      name: gameName,
      theme,
      assets: {},
      symbols,
      reelSets,
      scenes,
      winChecks,
    }
    const result = gameSpecSchema.safeParse(spec)

    if (!result.success) {
      window.alert(`The spec needs fixing before export:\n${result.error.issues.map((issue) => issue.message).join("\n")}`)
      return
    }

    const file = new Blob([JSON.stringify(result.data, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(file)
    const link = document.createElement("a")
    link.href = url
    link.download = `${gameName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "game"}-spec.json`
    link.click()
    URL.revokeObjectURL(url)
    setSaved(true)
  }

  const toggleSymbol = (symbolId: string) => {
    const included = activeReelSet.symbols.some((item) => item.symbolId === symbolId)
    const reelSymbols = included ? activeReelSet.symbols.filter((item) => item.symbolId !== symbolId) : [...activeReelSet.symbols, { symbolId, weight: 10 }]
    updateReelSet(activeReelSet.id, { symbols: reelSymbols })
    markDirty()
  }

  const updateWeight = (symbolId: string, weight: number) => {
    updateReelSet(activeReelSet.id, { symbols: activeReelSet.symbols.map((item) => item.symbolId === symbolId ? { ...item, weight } : item) })
    markDirty()
  }

  const addFeature = () => {
    const id = `feature-${Date.now()}`
    const reelSetId = `${id}-reels`
    setReelSets((items) => [...items, { id: reelSetId, name: "New feature reels", layout: { reels: 5, rows: 3 }, symbols: [] }])
    setScenes((items) => [...items, { id, name: "New feature", type: "feature", reelSetId }])
    setActiveSceneId(id)
    markDirty()
  }

  return <main className="min-h-screen bg-[#f7f7f8] text-slate-950">
    <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 lg:px-8"><div className="flex items-center gap-3"><div className="grid size-9 place-items-center rounded-xl bg-slate-950 text-white"><Sparkles className="size-4" /></div><span className="text-sm font-semibold">Slot Studio</span><span className="hidden rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-500 sm:inline">Game specification</span></div><div className="flex items-center gap-2"><span className="hidden text-xs text-slate-500 sm:inline">{saved ? "All changes saved" : "Unsaved changes"}</span><Button variant="outline" size="sm" onClick={() => setSaved(true)}>{saved ? <Check /> : <Save />}{saved ? "Saved" : "Save draft"}</Button><Button size="sm" onClick={downloadSpec}><Download />Download JSON</Button></div></div></header>
    <div className="mx-auto grid max-w-[1440px] lg:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="hidden border-r border-slate-200 bg-white px-4 py-8 lg:block"><p className="mb-3 px-3 text-[11px] font-semibold tracking-[0.12em] text-slate-400 uppercase">Specification</p><nav className="space-y-1 text-sm"><a className="flex items-center gap-3 rounded-lg bg-slate-100 px-3 py-2.5 font-medium" href="#overview"><Settings2 className="size-4" />Overview</a><a className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-slate-500" href="#reels"><Grid2X2 className="size-4" />Scene reels</a><a className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-slate-500" href="#scenes"><Clapperboard className="size-4" />Scenes</a><a className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-slate-500" href="#wins"><Target className="size-4" />Win checks</a></nav></aside>
      <section className="min-w-0 px-5 py-8 md:px-8 lg:px-10 lg:py-10"><div className="mb-8"><p className="mb-2 text-xs font-semibold tracking-[0.12em] text-violet-600 uppercase">Slot game definition</p><h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Build the game spec</h1><p className="mt-2 max-w-2xl text-sm text-slate-500">Every feature is a scene with its own linked reel setup, symbol weights, and win rules.</p></div>
        <Tabs defaultValue="overview" className="gap-6"><TabsList variant="line" className="w-full justify-start overflow-x-auto border-b border-slate-200 pb-1"><TabsTrigger value="overview" className="flex-none px-3">Overview</TabsTrigger><TabsTrigger value="reels" className="flex-none px-3">Reels & symbols</TabsTrigger><TabsTrigger value="scenes" className="flex-none px-3">Scenes <span className="ml-1 text-xs text-slate-400">{scenes.length}</span></TabsTrigger><TabsTrigger value="wins" className="flex-none px-3">Win checks</TabsTrigger></TabsList>
          <TabsContent value="overview" id="overview" className="max-w-4xl"><div className="grid gap-5 lg:grid-cols-[1.25fr_0.75fr]"><Card className="ring-slate-200"><CardHeader><CardTitle>Game details</CardTitle><CardDescription>Give the project a clear creative direction.</CardDescription></CardHeader><CardContent className="grid gap-4"><label className="grid gap-1.5 text-sm font-medium">Game name<Input value={gameName} onChange={inputChange(setGameName)} /></label><label className="grid gap-1.5 text-sm font-medium">Theme<Input value={theme} onChange={inputChange(setTheme)} /></label></CardContent></Card><Card className="bg-slate-950 text-white ring-0"><CardHeader><CardTitle className="text-white">At a glance</CardTitle><CardDescription className="text-slate-400">Scene-driven game structure.</CardDescription></CardHeader><CardContent className="grid grid-cols-2 gap-3"><div className="rounded-lg bg-white/10 p-3"><p className="text-2xl font-semibold">{scenes.length}</p><p className="mt-1 text-xs text-slate-400">scenes</p></div><div className="rounded-lg bg-white/10 p-3"><p className="text-2xl font-semibold">{symbols.length}</p><p className="mt-1 text-xs text-slate-400">symbol assets</p></div><div className="col-span-2 rounded-lg bg-violet-400/15 p-3 text-xs text-violet-100">The base game is a required scene. Features can have their own reel configuration.</div></CardContent></Card></div></TabsContent>
          <TabsContent value="reels" id="reels" className="max-w-5xl"><ScenePicker scenes={scenes} activeSceneId={activeScene.id} onChange={setActiveSceneId} /><Card className="mt-5 ring-slate-200"><CardHeader><div><CardTitle>{activeScene.name} reel configuration</CardTitle><CardDescription>Linked to “{activeReelSet.name}”. Symbols and weights apply only to this scene's reel set.</CardDescription></div></CardHeader><CardContent className="grid gap-5"><div className="grid max-w-md grid-cols-2 gap-4"><label className="grid gap-1.5 text-sm font-medium">Reels<NumberField min={1} value={activeReelSet.layout.reels} onChange={(reels) => { updateReelSet(activeReelSet.id, { layout: { ...activeReelSet.layout, reels } }); markDirty() }} /></label><label className="grid gap-1.5 text-sm font-medium">Rows<NumberField min={1} value={activeReelSet.layout.rows} onChange={(rows) => { updateReelSet(activeReelSet.id, { layout: { ...activeReelSet.layout, rows } }); markDirty() }} /></label></div><div className="overflow-x-auto"><div className="min-w-[640px]"><div className="grid grid-cols-[1.3fr_0.8fr_0.8fr_0.6fr] gap-3 border-b border-slate-100 pb-2 text-[11px] font-semibold tracking-[0.1em] text-slate-400 uppercase"><span>Symbol asset</span><span>Tier</span><span>On this reel set</span><span>Weight</span></div>{symbols.map((symbol) => { const entry = activeReelSet.symbols.find((item) => item.symbolId === symbol.id); return <div key={symbol.id} className="grid grid-cols-[1.3fr_0.8fr_0.8fr_0.6fr] items-center gap-3 border-b border-slate-100 py-3"><span className="font-medium">{symbol.name}</span><span className={`w-fit rounded px-2 py-1 text-xs font-medium ring-1 ring-inset ${categoryStyle[symbol.category]}`}>{symbol.category}</span><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(entry)} onChange={() => toggleSymbol(symbol.id)} />Included</label>{entry ? <NumberField min={1} value={entry.weight} onChange={(weight) => updateWeight(symbol.id, weight)} /> : <span className="text-sm text-slate-400">—</span>}</div>})}</div></div></CardContent></Card></TabsContent>
          <TabsContent value="scenes" id="scenes" className="max-w-4xl"><Card className="ring-slate-200"><CardHeader><div><CardTitle>Scene configuration</CardTitle><CardDescription>Link each scene to the reel set it should use. The base game is your default configuration.</CardDescription></div><Button size="sm" onClick={addFeature}><Plus />Add feature</Button></CardHeader><CardContent className="grid gap-3">{scenes.map((scene) => <div key={scene.id} className={`grid gap-3 rounded-xl border p-4 sm:grid-cols-[1.15fr_0.8fr_1fr_36px] sm:items-center ${scene.id === activeScene.id ? "border-violet-300 bg-violet-50/40" : "border-slate-200"}`}><Input value={scene.name} onChange={(event) => { updateScene(scene.id, { name: event.target.value }); markDirty() }} /><select aria-label={`${scene.name} type`} value={scene.type} disabled={scene.type === "base-game"} onChange={(event) => { updateScene(scene.id, { type: event.target.value as SceneSpec["type"] }); markDirty() }} className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-sm disabled:text-slate-400"><option value="base-game">Base game</option><option value="feature">Feature</option></select><select aria-label={`${scene.name} reel set`} value={scene.reelSetId} onChange={(event) => { updateScene(scene.id, { reelSetId: event.target.value }); markDirty() }} className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-sm">{reelSets.map((reelSet) => <option key={reelSet.id} value={reelSet.id}>{reelSet.name} · {reelSet.layout.reels}×{reelSet.layout.rows}</option>)}</select><Button aria-label={`Edit ${scene.name} reels`} variant="ghost" size="icon-sm" onClick={() => setActiveSceneId(scene.id)}><Grid2X2 className="text-slate-500" /></Button></div>)}</CardContent></Card></TabsContent>
          <TabsContent value="wins" id="wins" className="max-w-4xl"><ScenePicker scenes={scenes} activeSceneId={activeScene.id} onChange={setActiveSceneId} /><Card className="mt-5 ring-slate-200"><CardHeader><div><CardTitle>{activeScene.name} win checks</CardTitle><CardDescription>Rules are linked to the currently selected scene.</CardDescription></div><Button size="sm" onClick={() => { setWinChecks((items) => [...items, { id: `win-${Date.now()}`, sceneId: activeScene.id, name: "New win rule", pattern: "payline", minimumMatch: 3, payout: 5 }]); markDirty() }}><Plus />Add rule</Button></CardHeader><CardContent className="grid gap-3">{activeRules.map((rule) => <div key={rule.id} className="grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-[1.2fr_0.8fr_0.55fr_0.65fr_36px] sm:items-center"><Input value={rule.name} onChange={(event) => { updateRule(rule.id, { name: event.target.value }); markDirty() }} /><select aria-label={`${rule.name} pattern`} value={rule.pattern} onChange={(event) => { updateRule(rule.id, { pattern: event.target.value as WinCheckSpec["pattern"] }); markDirty() }} className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-sm"><option value="payline">Payline</option><option value="ways">Ways</option><option value="scatter">Scatter</option></select><label className="grid gap-1 text-[11px] font-medium text-slate-500">Match<NumberField min={1} value={rule.minimumMatch} onChange={(minimumMatch) => { updateRule(rule.id, { minimumMatch }); markDirty() }} /></label><label className="grid gap-1 text-[11px] font-medium text-slate-500">Payout ×<NumberField min={0} value={rule.payout} onChange={(payout) => { updateRule(rule.id, { payout }); markDirty() }} /></label><Button aria-label={`Remove ${rule.name}`} variant="ghost" size="icon-sm" onClick={() => { setWinChecks((items) => items.filter((item) => item.id !== rule.id)); markDirty() }}><Trash2 className="text-slate-400" /></Button></div>)}</CardContent></Card></TabsContent>
        </Tabs></section>
    </div>
  </main>
}
