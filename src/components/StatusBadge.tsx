import {
  Flame,
  Heart,
  Clock,
  Snowflake,
  CloudRain,
  Sparkles,
  Compass,
  MinusCircle,
  ShieldAlert,
} from 'lucide-react';

interface StatusBadgeProps {
  value: string;
  variant: 'mood' | 'level';
  size?: 'sm' | 'md';
}

export function StatusBadge({ value, variant, size = 'md' }: StatusBadgeProps) {
  const paddingClass =
    size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-xs';

  if (variant === 'mood') {
    const moodStyles: Record<
      string,
      { bg: string; text: string; border: string; Icon: typeof Heart }
    > = {
      'Antusias & Hangat': {
        bg: 'bg-[#FCE7F0]',
        text: 'text-[#831843]',
        border: 'border-[#F9A8D4]',
        Icon: Flame,
      },
      'Santai / Ramah': {
        bg: 'bg-[#ECFDF5]',
        text: 'text-[#065F46]',
        border: 'border-[#A7F3D0]',
        Icon: Heart,
      },
      'Sibuk / Lelah': {
        bg: 'bg-[#FFFBEB]',
        text: 'text-[#92400E]',
        border: 'border-[#FDE68A]',
        Icon: Clock,
      },
      'Dingin / Dry Text': {
        bg: 'bg-[#F1F5F9]',
        text: 'text-[#334155]',
        border: 'border-[#CBD5E1]',
        Icon: Snowflake,
      },
      'Bad Mood / Sensitif': {
        bg: 'bg-[#FFF1F2]',
        text: 'text-[#9F1239]',
        border: 'border-[#FECDD3]',
        Icon: CloudRain,
      },
    };

    const style = moodStyles[value] ?? {
      bg: 'bg-[#F5EDF2]',
      text: 'text-[#4A1942]',
      border: 'border-[#E6D4DF]',
      Icon: Heart,
    };
    const Icon = style.Icon;

    return (
      <span
        className={`inline-flex items-center gap-1.5 font-medium rounded-md border whitespace-nowrap shrink-0 ${paddingClass} ${style.bg} ${style.text} ${style.border}`}
      >
        <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{value}</span>
      </span>
    );
  }

  const levelStyles: Record<
    string,
    { bg: string; text: string; border: string; Icon: typeof Sparkles }
  > = {
    'Sinyal Kuat (Tertarik)': {
      bg: 'bg-[#ECFDF5]',
      text: 'text-[#15803D]',
      border: 'border-[#BBF7D0]',
      Icon: Sparkles,
    },
    'Ramah / Masih Penjajakan': {
      bg: 'bg-[#FDF2F8]',
      text: 'text-[#9D174D]',
      border: 'border-[#FBCFE8]',
      Icon: Compass,
    },
    'Netral / Sebatas Teman': {
      bg: 'bg-[#FFFBEB]',
      text: 'text-[#B45309]',
      border: 'border-[#FDE68A]',
      Icon: MinusCircle,
    },
    'Minim Sinyal / Pasif': {
      bg: 'bg-[#FFF1F2]',
      text: 'text-[#BE123C]',
      border: 'border-[#FECDD3]',
      Icon: ShieldAlert,
    },
  };

  const style = levelStyles[value] ?? {
    bg: 'bg-[#F5EDF2]',
    text: 'text-[#4A1942]',
    border: 'border-[#E6D4DF]',
    Icon: Compass,
  };
  const Icon = style.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium rounded-md border whitespace-nowrap shrink-0 ${paddingClass} ${style.bg} ${style.text} ${style.border}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{value}</span>
    </span>
  );
}
