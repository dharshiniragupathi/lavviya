import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { AppRoutes } from './routes/AppRoutes';

const App = () => (
  <AuthProvider>
    <CartProvider>
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: '#301A0D',
            color: '#F7F1E8',
            fontSize: '13px',
            borderRadius: '9999px',
            padding: '10px 18px',
          },
        }}
      />
      <AppRoutes />
    </CartProvider>
  </AuthProvider>
);

export default App;
