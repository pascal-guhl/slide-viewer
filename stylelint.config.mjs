const word = '[a-z][a-z0-9]*(-[a-z0-9]+)*';

export default {
  extends: 'stylelint-config-standard-scss',
  rules: {
    'max-nesting-depth': 3,
    // The rule from stylelint-scss also reads nested names such as &__title.
    'selector-class-pattern': null,
    'scss/selector-class-pattern': [
      `^${word}(__${word})?(--${word})?$`,
      { resolveNestedSelectors: true, message: 'Name classes in BEM: block__element--modifier' },
    ],
  },
};
