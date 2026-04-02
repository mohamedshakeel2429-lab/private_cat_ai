import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { SocketProvider } from "./context/SocketContext.tsx";
import Home from "./pages/Home.tsx";
import ChatRoom from "./pages/ChatRoom.tsx";

export default function App() {
  return (
    <Router>
      <SocketProvider>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/chat/:roomId" element={<ChatRoom />} />
        </Routes>
      </SocketProvider>
    </Router>
  );
}
