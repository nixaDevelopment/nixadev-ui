import React from 'react';
import { LazyMotion, MotionConfig, domAnimation } from 'framer-motion';

export interface NixaProviderProps {
  children: React.ReactNode;
  reducedMotion?: 'user' | 'always' | 'never';
}

export const NixaProvider: React.FC<NixaProviderProps> = ({
  children,
  reducedMotion = 'user',
}) => {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion={reducedMotion}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
};
