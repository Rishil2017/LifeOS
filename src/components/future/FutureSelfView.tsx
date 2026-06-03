import { motion } from 'framer-motion';
import { useState } from 'react';
import { FutureHero } from './FutureHero';
import { IdentityStatementsCard } from './IdentityStatementsCard';
import { MilestonesCard } from './MilestonesCard';
import { ProofGalleryCard } from './ProofGalleryCard';
import { RealityAlignmentCard } from './RealityAlignmentCard';
import { VisionBoard } from './VisionBoard';
import { ThreeSixNinePanel } from './ThreeSixNinePanel';

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.08 } },
};
const fade = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } },
};

export function FutureSelfView() {
  const [boardFullscreen, setBoardFullscreen] = useState(false);

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="pt-2 pb-12 space-y-5">
      <motion.div variants={fade}>
        <FutureHero />
      </motion.div>

      <motion.div variants={fade}>
        <RealityAlignmentCard />
      </motion.div>

      <motion.div variants={fade}>
        <ThreeSixNinePanel />
      </motion.div>

      <motion.div variants={fade}>
        <VisionBoard onExpand={() => setBoardFullscreen(true)} />
      </motion.div>

      {boardFullscreen && (
        <VisionBoard fullscreen onClose={() => setBoardFullscreen(false)} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <motion.div variants={fade}>
          <IdentityStatementsCard />
        </motion.div>
        <motion.div variants={fade}>
          <MilestonesCard />
        </motion.div>
      </div>

      <motion.div variants={fade}>
        <ProofGalleryCard />
      </motion.div>
    </motion.div>
  );
}
