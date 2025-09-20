import { motion } from "framer-motion";
import "../../tailwind.css";
import "../../styles.css";
import LoginForm from "../../components/LoginForm";
import logo from '../../assets/LOGO-ADES_HD.png';
import videoBackground from "../../assets/Fond.mp4";

const Logo = () => (
  <div className="flex justify-center mb-1">
    {/* Image du logo */}
    <img
      src={logo}
      alt="Logo ADES"
      className="w-50 h-50 object-container" 
    />
  </div>
);


const ADESLogin = () => {
  return (
    <div className="bg-custom min-h-screen bg-gray-100 flex items-center justify-center relative overflow-hidden">
            <video
                autoPlay
                loop
                muted
                playsInline 
                className="absolute  opacity-40 inset-0 object-cover w-full h-full z-[1]"
            >
                <source src={videoBackground} type="video/mp4" />
                Votre navigateur ne supporte pas la vidéo.
            </video>
         <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 3, ease: "easeInOut" }}
        className="w-[800px] h-[400px] bg-white  backdrop-blur-md border border-transparent rounded-lg shadow-lg relative z-10 flex"

        >
        <div className="w-1/2 p-20 flex flex-col justify-between">
          <div>
            <Logo />
          </div>
        </div>
        <div className="w-1/2 p-8 flex items-center">
          <LoginForm />
        </div>
        </motion.div>
    </div>
  );
};

export default ADESLogin;

