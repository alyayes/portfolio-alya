import type { FC, HTMLAttributes, ReactNode } from 'react';

export interface SpotlightCardProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
  className?: string;
  spotlightColor?: string;
}

declare const SpotlightCard: FC<SpotlightCardProps>;
export default SpotlightCard;
