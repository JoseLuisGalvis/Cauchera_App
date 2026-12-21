# Guía de MySQL Workbench (`cauchera.mwb`)

Como `.mwb` es el formato binario propio de **MySQL Workbench**, podés generar o actualizar el archivo `cauchera/db/model/cauchera.mwb` en 30 segundos directamente desde la migración oficial:

1. Abrí **MySQL Workbench**.
2. Menú **File → Import → Reverse Engineer MySQL Create Script...**
3. Seleccioná `cauchera/db/migrations/001_init.sql` y tildá **Place imported objects on a diagram**.
4. Guardá el modelo en `cauchera/db/model/cauchera.mwb` (**File → Save Model As...**).

El DER ya exportado a imagen lista para documentación está disponible en:
- `cauchera/db/model/DER.png`
- `cauchera/db/model/DER.svg`
