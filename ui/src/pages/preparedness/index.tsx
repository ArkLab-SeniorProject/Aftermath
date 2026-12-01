import { PageHeader } from '../../components/molecules/page-header';
import { PageContainer } from '../../components/molecules/page-container';
import { Paper, Typography } from '../../components/base-web';

export default function PreparednessHub() {
  return (
    <PageContainer>
      <PageHeader title='Preparedness' />
      <Paper
        sx={{
          p: 3,
          border: '1px dashed',
          borderColor: 'divider',
          textAlign: 'center',
        }}
      >
        <Typography variant='body2' color='text.secondary'>
          Preparedness content in development.
        </Typography>
      </Paper>
    </PageContainer>
  );
}
