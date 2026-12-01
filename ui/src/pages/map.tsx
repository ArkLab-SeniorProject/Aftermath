import { Paper, Typography } from '../components/base-web';
import { PageHeader } from '../components/molecules/page-header';
import { PageContainer } from '../components/molecules/page-container';

export default function MapPage() {
  return (
    <PageContainer>
      <PageHeader title='Map' />
      <Paper
        sx={{
          p: 3,
          border: '1px dashed',
          borderColor: 'divider',
          textAlign: 'center',
        }}
      >
        <Typography variant='body2' color='text.secondary'>
          Map features coming soon.
        </Typography>
      </Paper>
    </PageContainer>
  );
}
