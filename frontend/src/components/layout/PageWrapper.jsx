import { motion } from "framer-motion";

const variants = {
  initial:  { opacity: 0, y: 16 },
  animate:  { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } },
  exit:     { opacity: 0, y: -8, transition: { duration: 0.2 } },
};

export default function PageWrapper({ children }) {
  return (
    <motion.div variants={variants} initial="initial" animate="animate" exit="exit">
      {children}
    </motion.div>
  );
}
