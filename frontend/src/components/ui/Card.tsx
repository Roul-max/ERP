import React from 'react';
import { cn } from '../../utils/cn';

type CardProps = React.HTMLAttributes<HTMLDivElement> & {
  hover?: boolean;
};

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, hover, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(hover ? 'card-hover' : 'card', className)}
      {...props}
    />
  )
);
Card.displayName = 'Card';

export default Card;
