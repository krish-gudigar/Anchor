// ==================== VALIDATION MIDDLEWARE ====================

/**
 * Creates Express middleware that validates req.body against a Joi schema.
 * Returns 400 with details if validation fails.
 *
 * Usage:
 *   router.post('/thing', validate(addThingSchema), controller.addThing);
 */
function validate(schema) {
    return (req, res, next) => {
        // For multipart/form-data (file uploads), body may have string fields
        const { error, value } = schema.validate(req.body, {
            abortEarly: false,
            stripUnknown: true,
        });

        if (error) {
            const details = error.details.map(d => d.message).join('; ');
            return res.status(400).json({ error: details });
        }

        // Replace body with validated & sanitized values
        req.body = value;
        next();
    };
}

module.exports = { validate };
