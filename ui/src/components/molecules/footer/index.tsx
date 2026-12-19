import { Box, Typography } from '../../base-web';

export function Footer() {
  return (
    <Box
      component='footer'
      sx={{
        py: 2,
        px: 3,
        bgcolor: 'var(--surface-default)',
        borderTop: 1,
        borderColor: 'var(--border-default)',
      }}
    >
      <Typography variant='bodysmall' color='var(--text-secondary)' align='center'>
        Senior Project — Base Application
      </Typography>
    </Box>
  );
}

export default Footer;
