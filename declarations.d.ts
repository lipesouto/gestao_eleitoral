// Declarações para imports de CSS resolvidos pelo Metro (web), que o tsc não conhece.
declare module '*.css';

declare module '*.module.css' {
  const classes: { readonly [key: string]: string };
  export default classes;
}
