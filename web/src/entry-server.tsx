import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { PUBLIC_ROUTES } from './public-routes';

export { PUBLIC_ROUTES };

export function render(url: string): string {
  return renderToString(
    <AuthProvider>
      <SocketProvider>
        <StaticRouter location={url}>
          <App />
        </StaticRouter>
      </SocketProvider>
    </AuthProvider>
  );
}
