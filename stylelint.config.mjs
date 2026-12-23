const word = '[a-z][a-z0-9]*(-[a-z0-9]+)*';

export default {
  extends: 'stylelint-config-standard-scss',
  rules: {
    'max-nesting-depth': 3,
    'selector-class-pattern': [
      `^${word}(__${word})?(--${word})?$`,
      { message: 'Name classes in BEM: block__element--modifier' },
    ],
  },
};
