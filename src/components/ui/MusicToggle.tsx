import { VolumeX, Music } from 'lucide-react';
import { playHoverChime, playSoftPop } from '../../utils/sound';
import { useT } from '../../context/preferences';

interface MusicToggleProps {
  soundEnabled: boolean;
  audioUnlocked: boolean;
  onToggle: () => void;
}

// three little bars that bounce while the music is actually playing
function Equalizer() {
  return (
    <span aria-hidden="true" className="flex h-3 items-end gap-[2px]">
      {[0, 0.2, 0.4].map((delay) => (
        <span
          key={delay}
          className="music-eq-bar w-[3px] rounded-full bg-current"
          style={{ animationDelay: `${delay}s` }}
        />
      ))}
    </span>
  );
}

export function MusicToggle({ soundEnabled, audioUnlocked, onToggle }: MusicToggleProps) {
  const t = useT();
  const isPlaying = soundEnabled && audioUnlocked;
  const label = !soundEnabled ? t.music.off : isPlaying ? t.music.on : t.music.play;

  return (
    <button
      type="button"
      aria-pressed={soundEnabled}
      // keep the page-wide "first tap unlocks audio" listener from racing this click
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      onMouseEnter={() => playHoverChime(soundEnabled, 1)}
      onClick={() => {
        // only give click feedback when sound is (or is about to be) on
        if (!soundEnabled) playSoftPop(true, 1.15);
        onToggle();
      }}
      aria-label={soundEnabled ? t.music.turnOff : t.music.turnOn}
      title={soundEnabled ? t.music.turnOff : t.music.turnOn}
      className="!fixed bottom-4 left-4 sm:bottom-6 sm:left-6 z-40 glitter-glass-nav inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold text-[var(--ink)] transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
    >
      <span
        className={`flex items-center justify-center w-6 h-6 rounded-full transition-colors ${
          soundEnabled ? 'glitter-badge text-[var(--on-accent)]' : 'bg-[var(--chip)] text-[var(--ink-muted)]'
        }`}
      >
        {!soundEnabled ? (
          <VolumeX className="w-3.5 h-3.5" />
        ) : isPlaying ? (
          <Equalizer />
        ) : (
          <Music className="w-3.5 h-3.5" />
        )}
      </span>
      <span className="whitespace-nowrap">{label}</span>
    </button>
  );
}
