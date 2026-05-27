import { motion } from 'framer-motion';
import { HeroCard } from './HeroCard';
import { HabitsCard } from './HabitsCard';
import { MemoryCard } from './MemoryCard';
import { StatsCard } from './StatsCard';
import { YearHeatmap } from './YearHeatmap';
import { UpcomingCard } from './UpcomingCard';

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } },
};
const fade = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } },
};

export function Dashboard() {
  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="pt-2 pb-8 space-y-4">
      <motion.div variants={fade}>
        <HeroCard />
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <motion.div variants={fade} className="lg:col-span-2">
          <YearHeatmap />
        </motion.div>
        <motion.div variants={fade}>
          <HabitsCard />
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <motion.div variants={fade}>
          <StatsCard />
        </motion.div>
        <motion.div variants={fade}>
          <UpcomingCard />
        </motion.div>
        <motion.div variants={fade}>
          <MemoryCard />
        </motion.div>
      </div>
    </motion.div>
  );
}
