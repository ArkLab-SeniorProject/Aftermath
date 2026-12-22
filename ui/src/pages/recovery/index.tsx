import { Paper, Typography } from '../../components/base-web';
import { PageContainer } from '../../components/molecules/page-container';
import { PageHeader } from '../../components/molecules/page-header';

export default function RecoveryHub() {
  return (
    <PageContainer>
      <PageHeader title='Recovery' />
      <Paper
        sx={{
          p: 3,
          border: '1px dashed',
          borderColor: 'var(--border-default)',
          textAlign: 'center',
        }}
      >
        <Typography variant='bodysmall' color='var(--text-secondary)'>
          Recovery content in development.
        </Typography>
      </Paper>
    </PageContainer>
  );
}
