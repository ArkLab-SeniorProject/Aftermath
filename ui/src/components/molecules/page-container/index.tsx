import { CONTENT_MAX_WIDTH } from '../../../theme';
import { Box } from '../../base-web';

export interface PageContainerProps {
  children: React.ReactNode;
}

export function PageContainer({ children }: PageContainerProps) {
  return (
    <Box sx={{ maxWidth: CONTENT_MAX_WIDTH, mx: 'auto', px: 2, py: 3, width: '100%' }}>
      {children}
    </Box>
  );
}

export default PageContainer;
