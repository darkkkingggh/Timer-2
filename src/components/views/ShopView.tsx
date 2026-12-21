import { useState } from 'react';
import {
  BookOpen,
  Check,
  Crown,
  Flame,
  GraduationCap,
  Headphones,
  Lock,
  Medal,
  Palette,
  RefreshCw,
  Shield,
  Snowflake,
  Sparkles,
  Stethoscope,
  Sun,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  SHOP_ITEMS,
  THEMES,
  type ShopCategory,
  type ShopItem,
  type ThemePalette,
} from '../../data/neetData';
import { isThemeUnlocked, type WorkspaceState } from '../../utils/neetLogic';

interface ShopViewProps {
  state: WorkspaceState;
  activeTheme: ThemePalette;
  cycleIntervalSec: number;
  onBuyItem: (itemId: string) => void;
  onToggleEquipTitle: (label: string) => void;
  onToggleEquipBadge: (badgeId: string) => void;
  onSelectTheme: (themeId: string) => void;
  onToggleAutoCycle: () => void;
  onSetCycleInterval: (sec: 15 | 30 | 60) => void;
}

const ICON_MAP: Record<string, typeof Shield> = {
  shield: Shield,
  graduation: GraduationCap,
  trophy: Trophy,
  stethoscope: Stethoscope,
  crown: Crown,
  flame: Flame,
  book: BookOpen,
  target: Target,
  medal: Medal,
  palette: Palette,
  sparkles: Sparkles,
  sun: Sun,
  zap: Zap,
  snowflake: Snowflake,
  headphones: Headphones,
};

const CATEGORIES: { id: 'all' | ShopCategory; label: string }[] = [
  { id: 'all', label: 'All Rewards' },
  { id: 'title', label: 'Titles' },
  { id: 'badge', label: 'Badges' },
  { id: 'theme', label: 'Color Themes' },
  { id: 'powerup', label: 'Power-Ups' },
  { id: 'audio', label: 'Audio' },
];

export function ShopView({
  state,
  activeTheme,
  cycleIntervalSec,
  onBuyItem,
  onToggleEquipTitle,
  onToggleEquipBadge,
  onSelectTheme,
  onToggleAutoCycle,
  onSetCycleInterval,
}: ShopViewProps) {
  const [cat, setCat] = useState<'all' | ShopCategory>('all');
  const [paletteTier, setPaletteTier] = useState<'all' | 'starter' | 'classic_pack' | 'premium'>('all');

  const visibleItems =
    cat === 'all' ? SHOP_ITEMS : SHOP_ITEMS.filter((i) => i.category === cat);
  const visibleThemes =
    paletteTier === 'all' ? THEMES : THEMES.filter((t) => t.tier === paletteTier);

  const renderItemAction = (item: ShopItem) => {
    const owned = !item.consumable && state.purchased.includes(item.id);
    const canAfford = state.xp >= item.price;

    if (item.consumable && item.id === 'powerup_freeze') {
      return (
        <div className="flex items-center gap-2.5 shrink-0">
          <span className="font-mono-num text-xs text-sky-300">
            Held: {state.streakFreezes}
          </span>
          <button
            type="button"
            disabled={!canAfford || state.streakFreezes >= 10}
            onClick={() => onBuyItem(item.id)}
            className="px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-bold text-[#08090F] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            style={{ backgroundColor: activeTheme.accent }}
          >
            Buy · {item.price} XP
          </button>
        </div>
      );
    }

    if (owned) {
      if (item.category === 'title' && item.displayLabel) {
        const equipped = state.equippedTitle === item.displayLabel;
        return (
          <button
            type="button"
            onClick={() => onToggleEquipTitle(item.displayLabel!)}
            className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold border cursor-pointer whitespace-nowrap ${
              equipped
                ? 'bg-white/12 border-white/30 text-white'
                : 'border-white/12 text-white/75 hover:bg-white/8'
            }`}
          >
            {equipped ? 'Equipped' : 'Equip Title'}
          </button>
        );
      }
      if (item.category === 'badge') {
        const equipped = state.equippedBadges.includes(item.id);
        return (
          <button
            type="button"
            onClick={() => onToggleEquipBadge(item.id)}
            className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold border cursor-pointer whitespace-nowrap ${
              equipped
                ? 'bg-white/12 border-white/30 text-white'
                : 'border-white/12 text-white/75 hover:bg-white/8'
            }`}
          >
            {equipped ? 'Pinned' : 'Pin Badge'}
          </button>
        );
      }
      if (item.category === 'theme') {
        const matchedThemes = THEMES.filter((t) => t.shopItemId === item.id);
        if (matchedThemes.length > 0) {
          const isCurrent = matchedThemes.some((t) => t.id === state.themeId);
          return (
            <button
              type="button"
              onClick={() => onSelectTheme(matchedThemes[0].id)}
              className="px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold border border-white/15 text-white hover:bg-white/8 cursor-pointer whitespace-nowrap"
            >
              {isCurrent ? 'Active' : 'Apply Theme'}
            </button>
          );
        }
      }
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 shrink-0">
          <Check className="w-3.5 h-3.5" />
          Unlocked
        </span>
      );
    }

    return (
      <button
        type="button"
        disabled={!canAfford}
        onClick={() => onBuyItem(item.id)}
        className="px-4 py-2 min-h-[40px] rounded-xl text-xs font-bold text-[#08090F] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
        style={{ backgroundColor: activeTheme.accent }}
      >
        {item.price} XP
      </button>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white">XP Rewards Shop</h1>
          <p className="text-sm text-white/55">
            Unlock titles, badges, dynamic color palettes, Streak Freeze Shields, and Pro Focus Audio
          </p>
        </div>
        <div className="arena-surface rounded-2xl px-5 py-3 flex items-center gap-4 self-start sm:self-auto">
          <div>
            <div className="text-[11px] text-white/45">Available Balance</div>
            <div
              className="font-mono-num text-2xl font-bold accent-transition"
              style={{ color: activeTheme.accent }}
            >
              {state.xp} XP
            </div>
          </div>
          {state.streakFreezes > 0 && (
            <div className="pl-4 border-l border-white/10">
              <div className="text-[11px] text-white/45">Freeze Shields</div>
              <div className="font-mono-num text-lg font-bold text-sky-300 flex items-center gap-1">
                <Snowflake className="w-4 h-4" />
                {state.streakFreezes}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Live Dynamic Color Studio */}
      <div className="arena-surface rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-display text-sm font-bold text-white flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full shrink-0 accent-transition"
                style={{
                  background: `linear-gradient(135deg, ${activeTheme.accent}, ${activeTheme.secondary})`,
                }}
              />
              <span>Dynamic Color Studio · {activeTheme.name}</span>
            </div>
            <div className="text-xs text-white/50 mt-0.5">
              22 dual-tone obsidian palettes across UI, ambient aura, logo & charts
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center p-1 rounded-xl bg-[#08090F] border border-white/10">
              {([15, 30, 60] as const).map((sec) => {
                const selected = state.autoCycleTheme && cycleIntervalSec === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => {
                      onSetCycleInterval(sec);
                      if (!state.autoCycleTheme) onToggleAutoCycle();
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono-num font-semibold cursor-pointer transition-colors ${
                      selected ? 'bg-white/12 text-white' : 'text-white/45 hover:text-white'
                    }`}
                  >
                    {sec}s
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={onToggleAutoCycle}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[38px] rounded-xl border border-white/12 text-xs font-semibold text-white hover:bg-white/8 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${state.autoCycleTheme ? 'animate-spin' : ''}`}
                style={{ animationDuration: '6s', color: activeTheme.accent }}
              />
              {state.autoCycleTheme ? 'Auto-Shift On' : 'Locked'}
            </button>
          </div>
        </div>

        {/* Palette Tier Filter */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `All (${THEMES.length})` },
              { id: 'starter', label: `Starter (${THEMES.filter((t) => t.tier === 'starter').length})` },
              { id: 'classic_pack', label: `Classic Pack (${THEMES.filter((t) => t.tier === 'classic_pack').length})` },
              { id: 'premium', label: `Premium (${THEMES.filter((t) => t.tier === 'premium').length})` },
            ] as const
          ).map((tier) => (
            <button
              key={tier.id}
              type="button"
              onClick={() => setPaletteTier(tier.id)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                paletteTier === tier.id
                  ? 'bg-white/10 border-white/25 text-white'
                  : 'border-white/6 text-white/45 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              {tier.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
          {visibleThemes.map((t) => {
            const unlocked = isThemeUnlocked(t.id, state.purchased);
            const active = state.themeId === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTheme(t.id)}
                className={`p-2.5 rounded-xl border text-left flex items-center gap-2.5 min-h-[46px] transition-colors cursor-pointer ${
                  active
                    ? 'bg-white/10 border-white/35 text-white'
                    : unlocked
                      ? 'bg-white/[0.025] border-white/8 text-white/80 hover:bg-white/[0.06]'
                      : 'bg-white/[0.01] border-white/5 text-white/35'
                }`}
                style={active ? { borderColor: t.accent } : undefined}
              >
                <span
                  className="w-5 h-5 rounded-full shrink-0 border border-white/15"
                  style={{
                    background: `linear-gradient(135deg, ${t.accent} 0%, ${t.secondary} 100%)`,
                  }}
                />
                <span className="text-xs font-medium truncate flex-1">{t.name}</span>
                {!unlocked && <Lock className="w-3 h-3 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[#0F111A] border border-white/10 w-fit max-w-full overflow-x-auto">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCat(c.id)}
            className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              cat === c.id ? 'bg-white/12 text-white' : 'text-white/50 hover:text-white'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Shop Catalog Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {visibleItems.map((item) => {
          const Icon = ICON_MAP[item.iconName] || Sparkles;
          return (
            <div
              key={item.id}
              className="arena-surface rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: `${item.swatch}22`,
                    color: item.swatch,
                  }}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-display text-sm font-bold text-white flex items-center gap-2 flex-wrap">
                    <span>{item.name}</span>
                    {item.isNew && (
                      <span
                        className="text-[11px] font-semibold"
                        style={{ color: activeTheme.accent }}
                      >
                        New
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-white/55 mt-0.5 leading-relaxed">{item.desc}</p>
                </div>
              </div>
              {renderItemAction(item)}
            </div>
          );
        })}
      </div>
    </div>
  );
}
