import {AbsoluteFill} from 'remotion';

/** The fine horizontal weave of the brand background, laid over a whole scene so places and words share one surface. */
export const Weave: React.FC<{/** 1 is the bike videos' weave */ readonly strength?: number}> = ({strength = 1}) => (
  <AbsoluteFill style={{backgroundImage: `linear-gradient(rgba(242,245,248,${0.035 * strength}) 1px, transparent 1px)`, backgroundSize: '100% 4px'}} />
);
