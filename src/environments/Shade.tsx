import {AbsoluteFill} from 'remotion';

const ink = (alpha: number) => `rgba(30,40,48,${Math.min(0.85, alpha).toFixed(3)})`;

/** Soft charcoal behind a headline. Sits between the place and the rider, so words read well and the rider stays bright. */
export const Shade: React.FC<{readonly strength?: number; /** Above 1 it runs further down, for taller blocks of words */ readonly reach?: number}> = ({strength = 1, reach = 1}) => (
  <AbsoluteFill style={{background: `linear-gradient(${ink(0.05 * strength)}, ${ink(0.5 * strength)} 20%, ${ink(0.44 * strength)} ${33 * reach}%, ${ink(0)} ${46 * reach}%)`}} />
);

/** The same charcoal laid over the athlete, for close-ups where a body would stand behind the words. */
export const ShadeOver: React.FC<{readonly strength: number}> = ({strength}) => {
  const over = (alpha: number) => `rgba(30,40,48,${(alpha * strength).toFixed(3)})`;
  return <AbsoluteFill style={{background: `linear-gradient(${over(0.97)}, ${over(0.95)} 30%, ${over(0.62)} 42%, ${over(0)} 56%)`}} />;
};
