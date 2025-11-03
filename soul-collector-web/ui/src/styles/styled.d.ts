/**
 * Styled Components Theme Declaration
 * Extends the DefaultTheme interface to include our ThemeConfig
 */

import 'styled-components';
import { ThemeConfig } from './themes';

declare module 'styled-components' {
  export interface DefaultTheme extends ThemeConfig {}
}
